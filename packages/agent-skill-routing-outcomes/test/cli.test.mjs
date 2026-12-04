import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
const path=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[path('src/cli.mjs'),...args],{encoding:'utf8'});
const report=r=>JSON.parse(r.stdout);
async function fixture(t,expected,observed){
  const dir=await mkdtemp(join(tmpdir(),'skill-routing-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const a=join(dir,'private-expected.json'),b=join(dir,'private-observed.json');
  await writeFile(a,Buffer.isBuffer(expected)?expected:JSON.stringify(expected));
  await writeFile(b,Buffer.isBuffer(observed)?observed:JSON.stringify(observed));
  return run(a,b);
}
const e=(id,should_trigger)=>({id,should_trigger});
const o=(id,triggered)=>({id,triggered});
test('CLI counts every category and reports actual denominators',()=>{
  const r=run(path('examples/expected.json'),path('examples/observed.json'));
  assert.equal(r.status,0);
  assert.deepEqual(report(r),{matched:4,counts:{truePositive:1,falsePositive:1,trueNegative:1,falseNegative:1},
    rates:{accuracy:{numerator:2,denominator:4,rate:0.5},precision:{numerator:1,denominator:2,rate:0.5},
      recall:{numerator:1,denominator:2,rate:0.5},falsePositiveRate:{numerator:1,denominator:2,rate:0.5},
      falseNegativeRate:{numerator:1,denominator:2,rate:0.5}},findings:[]});
});
test('both empty and partially empty denominators produce null only where appropriate',async t=>{
  const empty=await fixture(t,{cases:[]},{observations:[]});
  assert.equal(empty.status,0);
  assert.ok(Object.values(report(empty).rates).every(x=>x.denominator===0&&x.rate===null));
  const r=await fixture(t,{cases:[e('negative',false)]},{observations:[o('negative',false)]});
  assert.equal(r.status,0);
  assert.equal(report(r).rates.falsePositiveRate.rate,0);
  assert.deepEqual(report(r).rates.recall,{numerator:0,denominator:0,rate:null});
});
test('duplicate, unobserved and unknown cases remain separate and excluded',async t=>{
  const r=await fixture(t,{cases:[e('private-a',true),e('private-a',false),e('private-b',true),e('private-absent',true),e(21,false)]},
    {observations:[o('private-a',true),o('private-b',true),o('private-b',false),o('private-unknown',true),o(21,false),o('21',true)]});
  assert.equal(r.status,1);
  assert.equal(report(r).matched,1);
  assert.deepEqual(report(r).findings,[
    {code:'DUPLICATE_EXPECTED_ID',side:'expected',index:0},{code:'DUPLICATE_EXPECTED_ID',side:'expected',index:1},
    {code:'UNOBSERVED_CASE',side:'expected',index:3},
    {code:'DUPLICATE_OBSERVED_ID',side:'observed',index:1},{code:'DUPLICATE_OBSERVED_ID',side:'observed',index:2},
    {code:'UNKNOWN_OBSERVED_ID',side:'observed',index:3},{code:'UNKNOWN_OBSERVED_ID',side:'observed',index:5},
  ]);
  assert.doesNotMatch(r.stdout,/private|unknown\.json/u);
});
test('malformed and oversized inputs fail closed',async t=>{
  const a=await fixture(t,{cases:[e('nonBoolean',1)]},{observations:[]});
  assert.equal(a.status,2);
  assert.deepEqual(report(a),{findings:[{code:'INVALID_FIXTURE',side:'expected'}]});
  const b=await fixture(t,{cases:[]},Buffer.alloc(256*1024+1,32));
  assert.equal(b.status,2);
  assert.deepEqual(report(b),{findings:[{code:'INVALID_FIXTURE',side:'observed'}]});
  assert.equal(a.stderr,'');assert.equal(b.stderr,'');
});
