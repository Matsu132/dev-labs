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
const tx=message=>({direction:'client_to_server',message:{jsonrpc:'2.0',...message}});
const rx=message=>({direction:'server_to_client',message:{jsonrpc:'2.0',...message}});
const req=id=>tx({id,method:'tools/list'});
const res=id=>rx({id,result:{}});
const input=rows=>({version:'2026-07-28',rows});
test('typed IDs and out-of-order replies work, with reuse after terminal error or success',()=>{
 assert.deepEqual(run(input([req(1),req('1'),res('1'),rx({id:1,error:{code:-32602,message:'inert'}}),req(1),res(1),tx({method:'notifications/progress'})])),[0,{findings:[]}]);
});
test('duplicate in-flight and orphan replies stay separate and redact IDs',()=>{
 assert.deepEqual(run(input([req('synthetic-marker'),req('synthetic-marker'),res(1),res('synthetic-marker'),res('synthetic-marker')])),[1,{findings:[
  {code:'DUPLICATE_ACTIVE_REQUEST',index:1},{code:'RESPONSE_WITHOUT_REQUEST',index:2},{code:'RESPONSE_WITHOUT_REQUEST',index:4},
 ]}]);
});
test('direction, invalid ID, and ID-less parse error are distinguished',()=>{
 assert.deepEqual(run(input([req(1),rx({error:{code:-32700,message:'inert'}}),res(1),req(null),rx({id:'s',method:'tools/list'}),tx({id:'s',result:{}})])),[1,{findings:[
  {code:'INVALID_REQUEST_ID',index:3},{code:'UNEXPECTED_REQUEST_DIRECTION',index:4},
  {code:'UNEXPECTED_RESPONSE_DIRECTION',index:5},
 ]}]);
});
test('distinct bounded and legacy fixture policy',()=>{
 assert.deepEqual(run({...input([req('a')]),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(input(Array(2049).fill(req('a')))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(input([req('x'.repeat(256*1024))])),[2,{code:'INVALID_INPUT'}]);
});
