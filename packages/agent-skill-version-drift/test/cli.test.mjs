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
const a='ab'.repeat(32),b='cd'.repeat(32);
const snapshot=(contentFingerprint,version)=>({contentFingerprint,...(version===undefined?{}:{version})});
async function fixture(t,before,after){
  const dir=await mkdtemp(join(tmpdir(),'skill-version-drift-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const p=join(dir,'private-before.json'),q=join(dir,'private-after.json');
  await writeFile(p,Buffer.isBuffer(before)?before:JSON.stringify(before));
  await writeFile(q,Buffer.isBuffer(after)?after:JSON.stringify(after));
  return run(p,q);
}
test('sample classifies content-only change through CLI',()=>{
  const r=run(file('examples/before.json'),file('examples/after.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{classification:'CONTENT_CHANGED_ONLY'});
});
test('classifies all four combinations without ordering versions',async t=>{
  for(const [content,version,classification] of [
    [a,'Synthetic-Label','UNCHANGED'],[a,'synthetic-label','VERSION_CHANGED_ONLY'],
    [b,'Synthetic-Label','CONTENT_CHANGED_ONLY'],[b,'Before-Label','BOTH_CHANGED'],
  ]){
    const r=await fixture(t,snapshot(a,'Synthetic-Label'),snapshot(content,version));
    assert.equal(r.status,0);
    assert.deepEqual(data(r),{classification});
    assert.doesNotMatch(r.stdout,/Synthetic-Label|private|abab|cdcd/iu);
  }
});
test('version absence on either side is not an inferred order or content result',async t=>{
  for(const [before,after] of [[snapshot(a),snapshot(b,'later')],[snapshot(a,'earlier'),snapshot(a)],[snapshot(a),snapshot(a)]]){
    const r=await fixture(t,before,after);
    assert.equal(r.status,0);
    assert.deepEqual(data(r),{classification:'NOT_APPLICABLE'});
  }
});
test('malformed digest, non-string or blank version, raw content and oversized inputs fail closed',async t=>{
  for(const wrong of [
    snapshot('abc','sample'),snapshot(b,null),snapshot(b,'  '),
    {...snapshot(b),body:'Never inspect this.'},Buffer.alloc(8*1024+1,32),
  ]){
    const r=await fixture(t,snapshot(a,'sample'),wrong);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{code:'INVALID_SNAPSHOT',side:'after'});
  }
});
