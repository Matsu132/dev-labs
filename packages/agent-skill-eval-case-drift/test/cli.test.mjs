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
const row=(id,prompt,expected_output)=>({id,prompt,expected_output});
const skill=(evals,skill_name='private-skill')=>({evals,skill_name});
async function fixture(t,a,b){
  const dir=await mkdtemp(join(tmpdir(),'skill-case-drift-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const p=join(dir,'private-before.json'),q=join(dir,'private-after.json');
  await writeFile(p,Buffer.isBuffer(a)?a:JSON.stringify(a));
  await writeFile(q,Buffer.isBuffer(b)?b:JSON.stringify(b));
  return run(p,q);
}
test('same saved case file is unchanged through CLI',()=>{
  const sample=file('examples/before.json');
  const r=run(sample,sample);
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{paired:3,findings:[]});
});
test('matches reordered cases and separates prompts, expectations, additions and removals',()=>{
  const r=run(file('examples/before.json'),file('examples/after.json'));
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{paired:2,findings:[
    {code:'PROMPT_CHANGED',before:0,after:1},{code:'EXPECTED_OUTPUT_CHANGED',before:0,after:1},
    {code:'EXPECTED_OUTPUT_CHANGED',before:1,after:0},{code:'CASE_REMOVED',before:2,after:null},
    {code:'CASE_ADDED',before:null,after:2},
  ]});
});
test('duplicate IDs on either side block only their matches and stay redacted',async t=>{
  const r=await fixture(t,skill([
    row(871,'Private one.','Output one.'),row(871,'Private two.','Output two.'),
    row(872,'Private three.','Output three.'),row(873,'Private four.','Output four.'),
  ]),skill([
    row(871,'Private one.','Output one.'),row(872,'Private three.','Output three.'),
    row(872,'Private variant.','Output variant.'),row(873,'Private four.','Output four.'),
  ]));
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{paired:1,findings:[
    {code:'DUPLICATE_CASE_ID',before:0,after:null},{code:'DUPLICATE_CASE_ID',before:1,after:null},
    {code:'DUPLICATE_CASE_ID',before:null,after:1},{code:'DUPLICATE_CASE_ID',before:null,after:2},
  ]});
  assert.doesNotMatch(r.stdout,/private|871|872|873|output variant/iu);
});
test('different skill identity, invalid IDs and input bounds never produce a partial comparison',async t=>{
  const wrong=await fixture(t,skill([]),skill([],'another-skill'));
  assert.equal(wrong.status,2);
  assert.deepEqual(data(wrong),{paired:null,findings:[{code:'SKILL_MISMATCH'}]});
  for(const bad of [skill([row(1.2,'Synthetic','Card')]),skill([row(33,'   ','Sample')]),Buffer.alloc(256*1024+1,32)]){
    const r=await fixture(t,skill([]),bad);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{paired:null,findings:[{code:'INVALID_CASE_FILE',side:'after'}]});
  }
});
