import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';

const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=input=>spawnSync(process.execPath,[file('src/cli.mjs'),input],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout).findings;
const row=(name,description)=>({name,description});
async function fixture(t,rows){
  const dir=await mkdtemp(join(tmpdir(),'description-duplicates-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const input=join(dir,'private-fixture.json');
  await writeFile(input,Buffer.isBuffer(rows)?rows:JSON.stringify({skills:rows}));
  return run(input);
}

test('different synthetic descriptions pass through CLI',()=>{
  const r=run(file('examples/clean.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});
test('separates exact and normalized-only rows, ignores same-name repetitions, never echoes values',async t=>{
  const r=await fixture(t,[
    row('private-one','Count colored cards.'),row('private-two','Count colored cards.'),
    row('private-three',' count  colored\tCARDS. '),row('private-one','Independent value.'),
    row('private-one','Independent value.'),
  ]);
  assert.equal(r.status,1);
  assert.equal(r.stderr,'');
  assert.deepEqual(data(r),[
    {code:'EXACT_DESCRIPTION_MATCH',index:0},{code:'EXACT_DESCRIPTION_MATCH',index:1},
    {code:'NORMALIZED_DESCRIPTION_MATCH',index:2},
  ]);
  assert.doesNotMatch(r.stdout,/private|cards|independent/iu);
});
test('whitespace and case fold do not remove punctuation, compose Unicode, or infer similar meaning',async t=>{
  const r=await fixture(t,[
    row('one','Count coloured shapes.'),row('two','Count coloured shapes!'),
    row('three','List cafe\u0301 notes.'),row('four','List café notes.'),row('five','Total the coloured shapes.'),
  ]);
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});
test('malformed and oversized fixtures return only a fixed error',async t=>{
  for(const value of [[row('plain',' ')],[row('bad name','Synthetic')],[row('long','猫'.repeat(1025))],Buffer.alloc(512*1024+1,32)]){
    const r=await fixture(t,value);
    assert.equal(r.status,2);
    assert.deepEqual(data(r),[{code:'INVALID_FIXTURE'}]);
  }
});
