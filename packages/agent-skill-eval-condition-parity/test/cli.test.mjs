import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';

const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=(...paths)=>spawnSync(process.execPath,[file('src/cli.mjs'),...paths],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout);
const saved=metadata=>({metadata,runs:[{notes:'ignored private result'}]});
async function fixture(t,before,after){
  const dir=await mkdtemp(join(tmpdir(),'skill-condition-parity-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const a=join(dir,'private-before.json'),b=join(dir,'private-after.json');
  await writeFile(a,Buffer.isBuffer(before)?before:JSON.stringify(saved(before)));
  await writeFile(b,Buffer.isBuffer(after)?after:JSON.stringify(saved(after)));
  return run(a,b);
}
test('matching samples compare case selection as a set and ignore result rows',()=>{
  const r=run(file('examples/before.json'),file('examples/after.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r).fields.map(row=>row.status),Array(5).fill('MATCH'));
});
test('changes and one-sided absence are separate and never reveal labels or counts',async t=>{
  const r=await fixture(t,
    {executor_model:'private-old',evals_run:[876,874],runs_per_configuration:785,fixture_revision:'private-v1'},
    {executor_model:'private-new',analyzer_model:'private-grader',evals_run:[876,875],runs_per_configuration:785});
  assert.equal(r.status,1);
  assert.equal(r.stderr,'');
  assert.deepEqual(data(r),{fields:[
    {field:'executorRole',status:'CHANGED'},{field:'analyzerRole',status:'MISSING_BEFORE'},
    {field:'trialCaseSelection',status:'CHANGED'},{field:'trialsPerConfiguration',status:'MATCH'},
    {field:'fixtureRevision',status:'MISSING_AFTER'},
  ]});
  assert.doesNotMatch(r.stdout,/private|87[4-6]|785|notes/iu);
});
test('zero and empty plan fields are present; absent on both is not a verified match',async t=>{
  const r=await fixture(t,{evals_run:[],runs_per_configuration:0},{evals_run:[]});
  assert.equal(r.status,1);
  assert.deepEqual(data(r).fields.map(row=>row.status),
    ['UNRECORDED_ON_BOTH','UNRECORDED_ON_BOTH','MATCH','MISSING_AFTER','UNRECORDED_ON_BOTH']);
  const empty=await fixture(t,{},{});
  assert.equal(empty.status,0);
  assert.ok(data(empty).fields.every(row=>row.status==='UNRECORDED_ON_BOTH'));
});
test('malformed selected fields, duplicate selection and oversized fixture fail closed',async t=>{
  for(const after of [
    {executor_model:false},{evals_run:[1,1]},{runs_per_configuration:1.5},{fixture_revision:' '},Buffer.alloc(256*1024+1,32),
  ]){
    const r=await fixture(t,{},after);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{code:'INVALID_FIXTURE',side:'after'});
  }
});
