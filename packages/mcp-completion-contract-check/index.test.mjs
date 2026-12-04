import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
function run(rows){
 const dir=mkdtempSync(join(tmpdir(),'mcp-progress-'));
 try{
  const path=join(dir,'in.json');
  writeFileSync(path,JSON.stringify(rows));
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),path],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const fixture=exchanges=>({capabilities:{completions:{}},catalog:{prompts:[{name:'sample'}],resourceTemplates:[{uriTemplate:'app://sample/{value}'}]},exchanges});
const prompt={type:'ref/prompt',name:'sample'};
const resource={type:'ref/resource',uri:'app://sample/{value}'};
const ex=(ref=prompt,completion={values:['neutral']})=>({request:{method:'completion/complete',params:{ref,argument:{name:'value',value:'ne'}}},response:{result:{resultType:'complete',completion}}});
test('prompt and exact resource template forms, optional metadata and errors',()=>{
 const error={...ex(),response:{error:{code:-32602,message:'placeholder'}}};
 assert.deepEqual(run(fixture([ex(),ex(resource,{values:['ok'],total:10,hasMore:true}),error])),[0,{findings:[]}]);
});
test('unknown references and invalid result fields show only code and index',()=>{
 const bad=ex({type:'ref/prompt',name:'private-marker'},{values:[false],total:-1,hasMore:'false'});
 assert.deepEqual(run(fixture([ex(),bad])),[1,{findings:[
  {code:'UNKNOWN_REFERENCE',index:1},{code:'INVALID_COMPLETION_VALUES',index:1},
  {code:'INVALID_COMPLETION_TOTAL',index:1},{code:'INVALID_COMPLETION_HAS_MORE',index:1},
 ]}]);
});
test('capability, reference type, argument strings, and result cardinality',()=>{
 const x=ex({type:'other',uri:'app://sample'}, {values:Array(101).fill('ok')});
 x.request.params.argument.value=3;
 const f=fixture([x]);
 delete f.capabilities;
 assert.deepEqual(run(f),[1,{findings:[
  {code:'COMPLETIONS_NOT_DECLARED',index:0},{code:'INVALID_REFERENCE',index:0},
  {code:'INVALID_ARGUMENT',index:0},{code:'INVALID_COMPLETION_VALUES',index:0},
 ]}]);
});
test('malformed containers return a fixed error',()=>{
 assert.deepEqual(run(fixture(Array(257).fill(ex()))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run({...fixture([ex()]),catalog:{prompts:[{}]}}),[2,{code:'INVALID_INPUT'}]);
});
