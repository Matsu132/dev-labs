import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {pinTool} from '../dist/mcp-tool-pin/src/index.js';
import {lintCatalog} from '../dist/mcp-catalog-lint/src/lint.js';
import {checkResult} from '../dist/mcp-result-contract-check/src/index.js';
import {checkRoutes} from '../dist/mcp-resource-route-check/src/index.js';
import {checkBehavior} from '../dist/mcp-annotation-behavior-check/src/index.js';
import {checkSubscription} from '../dist/mcp-subscription-contract-check/src/index.js';

const project=toolFindings=>({findings:toolFindings.map(({code,severity})=>severity?{code,severity}:{code})});
const previous={name:'read',description:'Synthetic'};
const pin=pinTool('sample',previous);
const fixtures=[
 ['lint_catalog',{catalog:{tools:[]}}, {catalog:{}}, f=>project(lintCatalog(f.catalog))],
 ['check_result',{result:{content:[]}}, {result:{content:[{type:'text'}]}},f=>project(checkResult(undefined,f.result))],
 ['check_resource_routes',{templates:[],samples:[]},{templates:[],samples:['app://x/missing']},f=>project(checkRoutes(f))],
 ['check_annotation_behavior',{annotations:{readOnlyHint:true},before:{x:1},after:{x:1}},{annotations:{readOnlyHint:true},before:{x:1},after:{x:2}},f=>project(checkBehavior(f))],
 ['check_subscription',{capabilities:{},requested:{},honored:{}},{capabilities:{},requested:{},honored:{toolsListChanged:true}},f=>project(checkSubscription(f))],
 ['check_pagination',{pages:[{items:[{id:'a'}]}]},{pages:[{items:[{id:'a'},{id:'a'}]}]},(_f,negative)=>negative?{findings:[{code:'DUPLICATE_ID'}]}:{count:1,findings:[]}],
 ['check_origin_policy',{policy:{hosts:['test.invalid'],origins:[]},headers:{host:'test.invalid'}},{policy:{hosts:['test.invalid'],origins:[]},headers:{host:'other.invalid'}},(_f,negative)=>negative?{allowed:false,status:403,reason:'host'}:{allowed:true}],
 ['check_tool_pin',{pin,previous,candidate:previous},{pin,previous,candidate:{...previous,description:'Changed'}},(_f,negative)=>negative?{status:'changed',categories:['description']}:{status:'match'}],
];
test('real stdio MCP lists read-only tools and checks positive and negative fixtures through each one',async t=>{
 const client=new Client({name:'fixture-test',version:'0.0.0'});
 t.after(()=>client.close());
 await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../bin/mcp.mjs',import.meta.url))],stderr:'pipe'}));
 const {tools}=await client.listTools();
 assert.deepEqual(tools.map(x=>x.name),fixtures.map(x=>x[0]));
 for(const tool of tools) assert.deepEqual(tool.annotations,{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false});
 for(const [name,good,bad,expect] of fixtures){
  const positive=expect(good,false),negative=expect(bad,true);
  assert.notDeepEqual(positive,negative,name);
  for(const [fixture,expected] of [[good,positive],[bad,negative]]){
   const result=await client.callTool({name,arguments:{fixture}});
   assert.equal(result.isError,undefined,name);
   assert.deepEqual(result.structuredContent,expected,name);
   assert.deepEqual(JSON.parse(result.content[0].text),expected,name);
  }
 }
 const invalid=await client.callTool({name:'check_result',arguments:{fixture:{schema:{pattern:'synthetic-marker'},result:{content:[]}}}});
 assert.equal(invalid.isError,true);
 assert.doesNotMatch(JSON.stringify(invalid),/synthetic-marker/);
});

test('wire size, depth and malformed UTF-8 fail without echoing the frame',()=>{
 const bin=fileURLToPath(new URL('../bin/mcp.mjs',import.meta.url));
 const cases=[JSON.stringify({marker:'x'.repeat(65536)})+'\n',
  '['.repeat(30)+'"synthetic-marker"'+']'.repeat(30)+'\n', Buffer.from([255,10])];
 for(const input of cases){
  const run=spawnSync(process.execPath,[bin],{input,encoding:'utf8',timeout:3000});
  assert.equal(run.status,2,run.stderr);
  assert.equal(run.stdout,'');
  assert.equal(run.stderr,'');
 }
});
