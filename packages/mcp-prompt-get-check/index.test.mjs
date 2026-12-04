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
const fixture=exchanges=>({catalog:{prompts:[{name:'sample',arguments:[{name:'topic',required:true}]}]},exchanges});
const entry=(args={topic:''},role='assistant')=>({request:{method:'prompts/get',params:{name:'sample',arguments:args}},response:{result:{resultType:'complete',messages:[{role,content:{type:'text',text:'inert-marker'}}]}}});
test('positive prompt response includes empty required string and preserves all result categories',()=>{
 const error={...entry(),response:{error:{code:-32602,message:'synthetic-marker'}}};
 const interim={...entry(),response:{result:{resultType:'input_required'}}};
 assert.deepEqual(run(fixture([entry(),error,interim])),[0,{findings:[],outcomes:{complete:1,protocolError:1,inputRequired:1}}]);
});
test('missing required argument, invalid role, and invalid basic content are distinct',()=>{
 const bad=entry({},'private-marker');
 bad.response.result.messages.push({role:'user',content:{type:'resource',resource:{uri:'app://synthetic',text:'x',blob:'y'}}});
 assert.deepEqual(run(fixture([entry(),bad])),[1,{findings:[
  {code:'MISSING_REQUIRED_ARGUMENTS',index:1},
  {code:'INVALID_ROLE',index:1,messageIndex:0},
  {code:'INVALID_CONTENT',index:1,messageIndex:1},
 ],outcomes:{complete:2,protocolError:0,inputRequired:0}}]);
});
test('unknown name, wrong argument type and malformed response',()=>{
 const bad=entry({topic:1});
 bad.request.params.name='private-marker';
 bad.response={result:{},error:{}};
 assert.deepEqual(run(fixture([bad])),[1,{findings:[
  {code:'UNKNOWN_PROMPT',index:0},{code:'INVALID_ARGUMENTS',index:0},{code:'INVALID_RESPONSE',index:0},
 ],outcomes:{complete:0,protocolError:0,inputRequired:0}}]);
});
test('ambiguous catalog and oversized fixture return fixed error',()=>{
 const f=fixture([entry()]);
 f.catalog.prompts.push(f.catalog.prompts[0]);
 assert.deepEqual(run(f),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(fixture([entry({topic:'x'.repeat(256*1024)})])),[2,{code:'INVALID_INPUT'}]);
});

test('optional resource MIME fields must be strings in both branches',()=>{
 const x=entry();
 x.response.result.messages=[
  {role:'user',content:{type:'resource_link',uri:'app://inert',name:'sample',mimeType:false}},
  {role:'assistant',content:{type:'resource',resource:{uri:'app://inert',text:'synthetic',mimeType:1}}},
  {role:'user',content:{type:'resource_link',uri:'app://inert',name:'sample'}},
  {role:'assistant',content:{type:'resource',resource:{uri:'app://inert',text:'synthetic',mimeType:'text/plain'}}},
 ];
 assert.deepEqual(run(fixture([x])),[1,{findings:[
  {code:'INVALID_CONTENT',index:0,messageIndex:0},{code:'INVALID_CONTENT',index:0,messageIndex:1},
 ],outcomes:{complete:1,protocolError:0,inputRequired:0}}]);
});
