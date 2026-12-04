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
const f=rows=>({version:'2026-07-28',rows});
const req=logLevel=>logLevel===undefined?{type:'request'}:{type:'request',logLevel};
const done=requestIndex=>({type:'complete',requestIndex});
const msg=(requestIndex,level,streamRequestIndex=requestIndex)=>({type:'notification',requestIndex,stream:'response',streamRequestIndex,level});
test('concurrent requests with their own stream and a request without logs pass',()=>{
 assert.deepEqual(run(f([req('info'),req('alert'),msg(1,'emergency'),msg(0,'info'),done(0),done(1),req()])),[0,{status:'checked',findings:[]}]);
});
test('absence of opt-in, threshold and stream mismatch are distinguished',()=>{
 assert.deepEqual(run(f([req(),req('warning'),msg(0,'info'),msg(1,'notice',0),{type:'notification',requestIndex:1,stream:'subscription',level:'emergency'}])),[1,{status:'checked',findings:[
  {code:'LOGGING_NOT_REQUESTED',index:2},{code:'WRONG_RESPONSE_STREAM',index:3},{code:'NOTIFICATION_BELOW_THRESHOLD',index:3},{code:'WRONG_RESPONSE_STREAM',index:4},
 ]}]);
});
test('closed, unmatched and invalid levels are redacted',()=>{
 assert.deepEqual(run(f([req('info'),done(0),msg(0,'info'),msg(7,'synthetic-marker'),req('private-marker')])),[1,{status:'checked',findings:[
  {code:'NOTIFICATION_AFTER_RESPONSE',index:2},{code:'UNKNOWN_REQUEST_ASSOCIATION',index:3},
  {code:'INVALID_NOTIFICATION_LOG_LEVEL',index:3},{code:'INVALID_REQUEST_LOG_LEVEL',index:4},
 ]}]);
});
test('legacy rows are not interpreted; extra payload fields and oversized input fail modern profile',()=>{
 assert.deepEqual(run({...f([{}]),version:'2025-11-25'}),[0,{status:'legacy_skipped',findings:[]}]);
 assert.deepEqual(run(f([req('debug'),{...msg(0,'debug'),data:'private-marker'}])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(2049).fill(req()))),[2,{code:'INVALID_INPUT'}]);
});
