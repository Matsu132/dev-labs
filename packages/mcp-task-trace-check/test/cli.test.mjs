import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../dist/cli.mjs',import.meta.url));
const evt=(event,task='private-task',status)=>({event,task,...(status===undefined?{}:{status})});
const check=(t,fixture)=>{
  const dir=mkdtempSync(join(tmpdir(),'mcp-task-trace-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'private-trace.json');
  writeFileSync(path,typeof fixture==='string'?fixture:JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/private-/);
  return {status:result.status,...JSON.parse(result.stdout)};
};

test('allows input waits and a completion after cancellation intent',t=>{
  const events=[evt('create',undefined,'working'),evt('status',undefined,'input_required'),evt('cancel'),
    evt('status',undefined,'working'),evt('status',undefined,'completed'),evt('status',undefined,'completed'),evt('result')];
  assert.deepEqual(check(t,{events}),{status:0,findings:[]});
});
test('flags results before completion and after terminal failure or cancellation',t=>{
  const events=[evt('create',undefined,'working'),evt('result'),evt('status',undefined,'failed'),evt('result'),
    evt('create','private-other','cancelled'),evt('result','private-other')];
  assert.deepEqual(check(t,{events}),{status:1,findings:[1,3,5].map(row=>({code:'RESULT_NOT_COMPLETED',row}))});
});
test('reports unknown handles, duplicate creation, and contradicted terminal state',t=>{
  const events=[evt('status',undefined,'working'),evt('result'),evt('cancel'),
    evt('create',undefined,'cancelled'),evt('create',undefined,'completed'),evt('status',undefined,'completed')];
  assert.deepEqual(check(t,{events}),{status:1,findings:[
    ...[0,1,2].map(row=>({code:'UNKNOWN_TASK',row})),
    {code:'DUPLICATE_TASK',row:4},{code:'TERMINAL_STATE_CONTRADICTION',row:5},
  ]});
});
test('an incomplete marker only suppresses unfinished lifecycle findings',t=>{
  const events=[evt('create',undefined,'working'),evt('status',undefined,'input_required'),evt('cancel'),evt('result')];
  assert.deepEqual(check(t,{events}),{status:1,findings:[
    {code:'UNFINISHED_TASK',row:1},{code:'RESULT_NOT_COMPLETED',row:3},
  ]});
  assert.deepEqual(check(t,{events,incomplete:true}),{status:1,findings:[{code:'RESULT_NOT_COMPLETED',row:3}]});
});
test('bounded normalized input fails safely without echoing data',t=>{
  for(const fixture of ['{',' '.repeat(1024*1024+1),{events:Array(2001).fill(evt('cancel'))},{events:[],incomplete:'yes'}]){
    assert.deepEqual(check(t,fixture),{status:2,findings:[{code:'INVALID_FIXTURE',row:null}]});
  }
  const events=[evt('create',undefined,'working'),{...evt('result'),payload:'private-secret'}];
  assert.deepEqual(check(t,{events}),{status:2,findings:[{code:'INVALID_FIXTURE',row:1}]});
});
