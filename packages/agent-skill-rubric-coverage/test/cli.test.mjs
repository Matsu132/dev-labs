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
const expected=(id,required)=>({id,required});
const observed=(id,pass)=>({id,pass,notes:'Private inert note.'});
async function fixture(t,rubric,judgments){
  const dir=await mkdtemp(join(tmpdir(),'skill-rubric-coverage-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const a=join(dir,'private-rubric.json'),b=join(dir,'private-judgments.json');
  await writeFile(a,JSON.stringify({checks:rubric}));
  await writeFile(b,Buffer.isBuffer(judgments)?judgments:JSON.stringify({checks:judgments,score:19,overall_pass:false}));
  return run(a,b);
}

test('an optional omission is reported but is not a failure; a recorded false is covered',()=>{
  const r=run(file('examples/rubric.json'),file('examples/judgments.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{matched:1,findings:[{code:'OPTIONAL_CHECK_OMITTED',side:'rubric',index:1}]});
});
test('missing, unknown and duplicate positions are independent and redacted',async t=>{
  const r=await fixture(t,[
    expected('hidden-duplicate-spec',true),expected('hidden-duplicate-spec',true),
    expected('hidden-required',true),expected('hidden-repeated-judgment',true),expected('hidden-ok',true),
  ],[
    observed('hidden-repeated-judgment',true),observed('hidden-repeated-judgment',false),
    observed('hidden-alien',true),observed('hidden-duplicate-spec',true),observed('hidden-ok',false),
  ]);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{matched:1,findings:[
    {code:'DUPLICATE_EXPECTED_CHECK',side:'rubric',index:0},
    {code:'DUPLICATE_EXPECTED_CHECK',side:'rubric',index:1},
    {code:'MISSING_REQUIRED_CHECK',side:'rubric',index:2},
    {code:'DUPLICATE_JUDGMENT',side:'judgments',index:0},
    {code:'DUPLICATE_JUDGMENT',side:'judgments',index:1},
    {code:'UNKNOWN_JUDGMENT',side:'judgments',index:2},
  ]});
  assert.doesNotMatch(r.stdout,/hidden|private|score|false/iu);
});
test('case-sensitive IDs and all-recorded options are compared without grading',async t=>{
  const r=await fixture(t,[expected('check',true),expected('extra',false)],[observed('Check',true),observed('extra',false)]);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{matched:1,findings:[
    {code:'MISSING_REQUIRED_CHECK',side:'rubric',index:0},{code:'UNKNOWN_JUDGMENT',side:'judgments',index:0},
  ]});
});
test('non-Boolean flags and oversized input fail closed',async t=>{
  const invalid=await fixture(t,[expected('plain',null)],[]);
  assert.equal(invalid.status,2);
  assert.deepEqual(data(invalid),{matched:null,findings:[{code:'INVALID_FIXTURE',side:'rubric'}]});
  const tooLarge=await fixture(t,[],Buffer.alloc(256*1024+1,32));
  assert.equal(tooLarge.status,2);
  assert.equal(tooLarge.stderr,'');
  assert.deepEqual(data(tooLarge),{matched:null,findings:[{code:'INVALID_FIXTURE',side:'judgments'}]});
});
