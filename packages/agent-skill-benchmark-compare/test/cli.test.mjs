import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[file('src/cli.mjs'),...args],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout);
const row=(eval_id,configuration,run_number,passed,total)=>({
  eval_id,configuration,run_number,result:{passed,failed:total-passed,total,pass_rate:total?passed/total:0},
});
async function pair(t,before,after){
  const root=await mkdtemp(join(tmpdir(),'skill-benchmark-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const p=join(root,'private-before.json'),q=join(root,'private-after.json');
  await writeFile(p,Buffer.isBuffer(before)?before:JSON.stringify(before));
  await writeFile(q,Buffer.isBuffer(after)?after:JSON.stringify(after));
  return run(p,q);
}
test('same benchmark is unchanged',()=>{
  const sample=file('examples/before.json');
  const r=run(sample,sample);
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{matched:3,findings:[]});
});
test('pairs in reordered reports: both transitions, changed denominator and unmatched',()=>{
  const r=run(file('examples/before.json'),file('examples/after.json'));
  assert.equal(r.status,1);
  const report=data(r);
  assert.equal(report.matched,2);
  assert.deepEqual(report.findings,[
    {codes:['DENOMINATOR_CHANGED','PASS_TO_FAIL','PASS_RATE_CHANGED'],before:{index:0,passed:2,total:2,passRate:1},after:{index:1,passed:1,total:3,passRate:1/3}},
    {codes:['FAIL_TO_PASS','PASS_RATE_CHANGED'],before:{index:1,passed:1,total:2,passRate:0.5},after:{index:0,passed:2,total:2,passRate:1}},
    {code:'UNMATCHED_RUN',side:'before',index:2},
    {code:'UNMATCHED_RUN',side:'after',index:2},
  ]);
});
test('must exactly match configuration and run number; duplicates remain ambiguous',async t=>{
  const r=await pair(t,{runs:[
    row(1,'synthetic',1,1,1),row(1,'synthetic',1,1,1),row(2,'private-config',1,1,1),row(3,'synthetic',1,1,1),
  ]},{runs:[
    row(1,'synthetic',1,0,1),row(2,'Private-config',1,1,1),row(3,'synthetic',2,1,1),
  ]});
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{matched:0,findings:[
    {code:'DUPLICATE_RUN',side:'before',index:0},{code:'DUPLICATE_RUN',side:'before',index:1},
    {code:'UNMATCHED_RUN',side:'after',index:0},{code:'UNMATCHED_RUN',side:'before',index:2},
    {code:'UNMATCHED_RUN',side:'before',index:3},{code:'UNMATCHED_RUN',side:'after',index:1},
    {code:'UNMATCHED_RUN',side:'after',index:2},
  ]});
  assert.doesNotMatch(r.stdout,/private-config|synthetic/iu);
});
test('zero expectations are unscored and unrelated raw results are ignored',async t=>{
  const a={metadata:{skill_path:'/private/never-show'},runs:[{...row(1,'private-config',1,0,0),notes:['Never Echo']}]};
  const b={runs:[{...row(1,'private-config',1,1,1),expectations:[{text:'Never Echo'}]}]};
  const r=await pair(t,a,b);
  assert.equal(r.status,1);
  assert.deepEqual(data(r).findings[0].codes,['DENOMINATOR_CHANGED','UNSCORED_PAIR']);
  assert.doesNotMatch(r.stdout,/private|never echo/iu);
});
test('invalid shape or bounded read causes redacted error, no partial comparison',async t=>{
  for(const bad of [Buffer.alloc(512*1024+1,32),{runs:[{...row(1,'x',1,1,1),result:{passed:1,failed:2,total:1,pass_rate:1}}]}, {runs:[{...row(1,'x',1,1,1),configuration:''}]}]){
    const r=await pair(t,{runs:[]},bad);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{matched:null,findings:[{code:'INVALID_FIXTURE',side:'after'}]});
  }
});
