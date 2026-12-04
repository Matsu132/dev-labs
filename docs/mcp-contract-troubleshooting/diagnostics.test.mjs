import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const name='demo_label';
const examples=()=>{
  const catalog={tools:[{name,description:'Prepare a demo label.',
    inputSchema:{type:'object',required:['label'],properties:{label:{type:'string'}}},
    outputSchema:{type:'object',required:['ok'],properties:{ok:{type:'boolean'}}}}]};
  return {catalog,calls:[{name,arguments:{label:'Demo'}}],
    result:{structuredContent:{ok:true},content:[{type:'text',text:'{"ok":true}'}]}};
};
const invocation={
  catalog:({catalog})=>['packages/mcp-catalog-lint/dist/cli.js','--format','json',catalog],
  call:({catalog,calls})=>['packages/mcp-tool-call-check/cli.mjs',catalog,calls],
  result:({catalog,result})=>['packages/mcp-result-contract-check/dist/src/cli.js',
    '--expect-outcome','success','--from-catalog',catalog,name,result],
};
const table=[
  ['catalog','DUPLICATE_NAME',f=>f.catalog.tools.push(f.catalog.tools[0])],
  ['catalog','INPUT_SCHEMA',f=>{f.catalog.tools[0].inputSchema={type:'string'};}],
  ['call','UNKNOWN_TOOL',f=>{f.calls[0].name='demo_typo';}],
  ['call','REQUIRED_ARGUMENT',f=>{delete f.calls[0].arguments.label;}],
  ['call','ARGUMENT_TYPE',f=>{f.calls[0].arguments.label=10;}],
  ['result','MISSING_STRUCTURED_CONTENT',f=>{delete f.result.structuredContent;}],
  ['result','SCHEMA_type',f=>{
    f.result.structuredContent.ok='true';
    f.result.content[0].text=JSON.stringify(f.result.structuredContent);
  }],
];

function check(t,stage,values,caseName,expected){
  const directory=mkdtempSync(join(tmpdir(),'doc-contract-cases-'));
  t.after(()=>rmSync(directory,{recursive:true,force:true}));
  const paths=Object.fromEntries(Object.entries(values).map(([key,value])=>{
    const filename=join(directory,key+'.json');
    writeFileSync(filename,JSON.stringify(value));
    return [key,filename];
  }));
  const proc=spawnSync(process.execPath,invocation[stage](paths),{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(proc.error);
  assert.equal(proc.status,expected.length?1:0,caseName+': '+(proc.stderr||proc.stdout));
  assert.equal(proc.stderr,'');
  assert.deepEqual(JSON.parse(proc.stdout).findings.map(f=>f.code),expected);
}
for(const [stage,code,change] of table){
  test(stage+' '+code,t=>{
    const original=examples();
    const edited=examples();
    change(edited);
    check(t,stage,edited,'planted fixture',[code]);
    check(t,stage,original,'corrected fixture',[]);
  });
}
