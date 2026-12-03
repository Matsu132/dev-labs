import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
const row=(method,fields={})=>({method,task:'private-id',...fields});
const create=state=>row('message/send',{created:true,state});
const poll=state=>row('tasks/get',{state});
function check(t,fixture){
  const dir=mkdtempSync(join(tmpdir(),'a2a-trace-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'private-file.json');
  writeFileSync(path,typeof fixture==='string'?fixture:JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/private-/);
  return {status:result.status,...JSON.parse(result.stdout)};
}

test('accepts interrupted/resumed work, cancel intent, and final artifacts',t=>{
  assert.deepEqual(check(t,[create('submitted'),poll('working'),poll('input-required'),
    poll('auth-required'),row('tasks/cancel'),poll('working'),
    row('message/stream',{artifacts:['private-early']}),
    row('message/stream',{state:'completed',artifacts:['private-final']}),
    row('tasks/get',{state:'completed',artifacts:['private-early','private-final']})]),{status:0,findings:[]});
  assert.deepEqual(check(t,[create('rejected'),poll('rejected')]),{status:0,findings:[]});
});
test('does not infer missing intermediate polls, but flags terminal changes and submitted regression',t=>{
  assert.deepEqual(check(t,[create('submitted'),poll('completed'),poll('working'),poll('failed')]),{
    status:1,findings:[{code:'INVALID_TRANSITION',row:2},{code:'INVALID_TRANSITION',row:3}],
  });
  assert.deepEqual(check(t,[create('working'),poll('submitted')]),{
    status:1,findings:[{code:'INVALID_TRANSITION',row:1}],
  });
});
test('flags new artifacts only after a confirmed terminal row',t=>{
  assert.deepEqual(check(t,[create('working'),row('message/stream',{state:'completed',artifacts:['private-known']}),
    row('tasks/get',{state:'completed',artifacts:['private-known','private-late']})]),{
    status:1,findings:[{code:'ARTIFACT_AFTER_TERMINAL',row:2}],
  });
});
test('flags unknown get/stream references and duplicate creations',t=>{
  assert.deepEqual(check(t,[poll('working'),row('message/stream',{artifacts:['private-unknown']}),
    create('submitted'),create('working'),poll('completed')]),{status:1,findings:[
    {code:'UNKNOWN_TASK',row:0},{code:'UNKNOWN_TASK',row:1},{code:'DUPLICATE_TASK',row:3},
  ]});
});
test('reports malformed rows and unknown method/state without echoing values',t=>{
  for(const [entry,code] of [
    [{method:'tasks/get'},'INVALID_FIXTURE'],[row('tasks/get'),'INVALID_FIXTURE'],
    [row('tasks/get',{created:true,state:'working'}),'INVALID_FIXTURE'],
    [row('private-unknown',{state:'working'}),'UNKNOWN_METHOD'],[poll('private-unknown'),'UNKNOWN_STATE'],
  ]){
    assert.deepEqual(check(t,[create('working'),entry]),{status:2,findings:[{code,row:1}]});
  }
  for(const fixture of ['{',' '.repeat(1024*1024+1),Array(2001).fill(create('working'))]){
    assert.deepEqual(check(t,fixture),{status:2,findings:[{code:'INVALID_FIXTURE',row:null}]});
  }
});
