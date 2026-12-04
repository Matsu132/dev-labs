import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

test('stdio MCP lists accurate annotations and returns representative results for all six tools', {timeout:30000}, async t=>{
 const fixture=await mkdtemp(path.join(tmpdir(),'codegraph-mcp-'));
 const root=path.join(fixture,'source');
 await mkdir(root);
 const a="import {helper} from './b.js';\nexport function main(){return helper();}\nimport './missing';";
 const b='export function helper(){return 1;}';
 await writeFile(path.join(root,'a.ts'),a);
 await writeFile(path.join(root,'b.ts'),b);
 const client=new Client({name:'test',version:'1.0.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../dist/mcp.js',import.meta.url)),root],stderr:'pipe'});
 t.after(async()=>{
  try{await client.close();}finally{await rm(fixture,{recursive:true,force:true});}
 });
 await client.connect(transport);

 const listed=(await client.listTools()).tools;
 const read={readOnlyHint:true,openWorldHint:false};
 assert.deepEqual(Object.fromEntries(listed.map(tool=>[tool.name,tool.annotations])),{
  graph_overview:read,
  graph_search:read,
  graph_inspect:read,
  graph_context:read,
  graph_diagnostics:read,
  graph_refresh:{readOnlyHint:false,destructiveHint:true,idempotentHint:false,openWorldHint:false},
 });
 assert.equal(listed.length,6);
 const request=(name,args={})=>client.callTool({name,arguments:args});
 const call=async(name,args={})=>{
  const result=await request(name,args);
  assert.notEqual(result.isError,true,name);
  assert.ok(result.structuredContent,name);
  assert.deepEqual(JSON.parse(result.content[0].text),result.structuredContent,name);
  return result.structuredContent;
 };

 const overview=await call('graph_overview');
 assert.equal(overview.files,2);
 assert.equal(overview.edges,1);
 assert.deepEqual(overview.directories,[{directory:'.',files:2}]);

 const search=await call('graph_search',{query:'main'});
 assert.equal(search.total,1);
 assert.deepEqual(search.matches.map(({file,symbol,line})=>({file,symbol,line})),[{file:'a.ts',symbol:'main',line:2}]);

 const inspect=await call('graph_inspect',{file:'a.ts'});
 assert.equal(inspect.file,'a.ts');
 assert.deepEqual(inspect.dependencies.items.map(edge=>edge.file),['b.ts']);
 assert.deepEqual(inspect.symbols,['main']);
 assert.equal((await request('graph_inspect',{file:'not-indexed.ts'})).isError,true);

 const impact=await call('graph_context',{files:['b.ts'],direction:'dependents'});
 assert.deepEqual(impact.files.map(({file,distance,via})=>({file,distance,via})),[
  {file:'b.ts',distance:0,via:null},
  {file:'a.ts',distance:1,via:'b.ts'},
 ]);

 const diagnostics=await call('graph_diagnostics');
 assert.equal(diagnostics.cycleGroups,0);
 assert.equal(diagnostics.unresolvedCount,1);
 assert.equal(diagnostics.unresolved[0].from,'a.ts');

 const c='export function newlyAdded(){}';
 await writeFile(path.join(root,'c.ts'),c);
 assert.equal((await call('graph_search',{query:'newlyAdded'})).total,0);
 const refreshed=await call('graph_refresh');
 assert.equal(refreshed.files,3);
 assert.equal((await call('graph_search',{query:'newlyAdded'})).total,1);

 const moved=path.join(fixture,'source temporarily absent');
 await rename(root,moved);
 try{
  const failed=await request('graph_refresh');
  assert.equal(failed.isError,true);
  assert.match(failed.content[0].text,/previous snapshot retained/);
  const retained=await call('graph_overview');
  assert.deepEqual(retained,refreshed);
  assert.equal((await call('graph_search',{query:'newlyAdded'})).total,1);
 }finally{
  await rename(moved,root);
 }
 assert.deepEqual((await readdir(root)).sort(),['a.ts','b.ts','c.ts']);
 assert.deepEqual(await Promise.all(['a.ts','b.ts','c.ts'].map(file=>readFile(path.join(root,file),'utf8'))),[a,b,c]);
});

test('stdio MCP inspect can opt into the first resolved import coordinates', {timeout:30000}, async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'codegraph-mcp-locations-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 await writeFile(path.join(root,'a.ts'),[
  'import {',
  '  helper',
  "} from './b';",
  "import './b'; export {helper as again} from './b';",
  "export {value} from './c';",
  "const later = import('./d');",
  "const earlier = require('./e');",
  "import './missing';",
 ].join('\n'));
 for (const [file,source] of [['b.ts','export const helper = 1;'],['c.ts','export const value = 2;'],['d.ts','export {};'],['e.ts','export {};']]) {
  await writeFile(path.join(root,file),source);
 }
 const client=new Client({name:'test',version:'1.0.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../dist/mcp.js',import.meta.url)),root],stderr:'pipe'});
 t.after(()=>client.close());
 await client.connect(transport);
 const inspect=async(file,options={})=>{
  const result=await client.callTool({name:'graph_inspect',arguments:{file,...options}});
  assert.notEqual(result.isError,true);
  return result.structuredContent;
 };
 const plain=await inspect('a.ts');
 assert.equal(plain.dependencies.items.some(edge=>'importLocation' in edge),false);
 const inspected=await inspect('a.ts',{includeImportLocations:true});
 assert.deepEqual(inspected.dependencies.items.map(edge=>[edge.file,edge.importLocation]),[
  ['b.ts',{line:3,column:8}],
  ['c.ts',{line:5,column:21}],
  ['d.ts',{line:6,column:22}],
  ['e.ts',{line:7,column:25}],
 ]);
 assert.deepEqual(inspected.unresolved,[{from:'a.ts',specifier:'./missing'}]);
 assert.deepEqual((await inspect('b.ts',{includeImportLocations:true})).dependents.items[0].importLocation,{line:3,column:8});
 assert.equal((await inspect('a.ts',{includeImportLocations:true,limit:1})).dependencies.items.length,1);
 await writeFile(path.join(root,'a.ts'),"\nimport './b';");
 assert.notEqual((await client.callTool({name:'graph_refresh',arguments:{}})).isError,true);
 assert.deepEqual((await inspect('a.ts',{includeImportLocations:true})).dependencies.items[0].importLocation,{line:2,column:8});
});
