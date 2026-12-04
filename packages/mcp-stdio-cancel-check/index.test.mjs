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
const fixture=(rows,opts={})=>({version:'2026-07-28',transport:'stdio',ordered:true,fromSessionStart:true,rows,...opts});
const client=(type,requestId)=>({type,requestId,direction:'client_to_server'});
const server=(type,requestId)=>({type,requestId,direction:'server_to_client'});
test('active correlation stays typed and cancellation is not a stopping witness',()=>{
 assert.deepEqual(run(fixture([client('request',1),client('request','1'),client('cancel',1),server('response','1'),client('cancel',1),server('response',1)])),[0,{observations:[
  {code:'CANCEL_MATCHED_ACTIVE',index:2,level:'note'},{code:'CANCEL_MATCHED_ACTIVE',index:4,level:'note'},
 ]}]);
});
test('unknown and after-completion are distinct, explicit reuse restores active',()=>{
 assert.deepEqual(run(fixture([client('request','private-marker'),server('response','private-marker'),client('cancel','private-marker'),
  client('cancel','unknown-marker'),client('request','private-marker'),client('cancel','private-marker')])),[1,{observations:[
  {code:'CANCEL_AFTER_COMPLETION',index:2,level:'error'},{code:'CANCEL_REQUEST_UNKNOWN',index:3,level:'error'},
  {code:'CANCEL_MATCHED_ACTIVE',index:5,level:'note'},
 ]}]);
});
test('unordered or partial inputs and server-originated cancel remain unknown/out of scope',()=>{
 assert.deepEqual(run(fixture([client('request','a'),client('cancel','a'),server('cancel','a')],{ordered:false})),[0,{observations:[
  {code:'CANCEL_ORDER_UNKNOWN',index:1,level:'note'},{code:'SERVER_CANCEL_OUT_OF_SCOPE',index:2,level:'note'},
 ]}]);
 assert.deepEqual(run(fixture([client('cancel','missing')],{fromSessionStart:false})),[0,{observations:[
  {code:'CANCEL_ORDER_UNKNOWN',index:0,level:'note'},
 ]}]);
});
test('direction, duplicate request and fixture profile are validated',()=>{
 assert.deepEqual(run(fixture([client('request',1),client('request',1),client('response',1),client('cancel',1)])),[1,{observations:[
  {code:'DUPLICATE_ACTIVE_REQUEST',index:1,level:'error'},{code:'UNEXPECTED_DIRECTION',index:2,level:'error'},
  {code:'CANCEL_ORDER_UNKNOWN',index:3,level:'note'},
 ]}]);
 assert.deepEqual(run(fixture([client('cancel',1)],{transport:'http'})),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(fixture(Array(2049).fill(client('cancel',1)))),[2,{code:'INVALID_INPUT'}]);
});

test('a response cannot clear duplicate ambiguity until all pending duplicates drain',()=>{
 const id='synthetic-duplicate';
 assert.deepEqual(run(fixture([
  client('request',id),client('request',id),server('response',id),client('cancel',id),
  server('response',id),client('cancel',id),client('request',id),client('cancel',id),
 ])),[1,{observations:[
  {code:'DUPLICATE_ACTIVE_REQUEST',index:1,level:'error'},
  {code:'CANCEL_ORDER_UNKNOWN',index:3,level:'note'},
  {code:'CANCEL_AFTER_COMPLETION',index:5,level:'error'},
  {code:'CANCEL_MATCHED_ACTIVE',index:7,level:'note'},
 ]}]);
});
