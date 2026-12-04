import {spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=(...paths)=>spawnSync(process.execPath,[file('src/cli.mjs'),...paths],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout);
async function fixture(t){
  const dir=await mkdtemp(join(tmpdir(),'skill-license-reference-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const root=join(dir,'synthetic-fixture');
  const meta=join(dir,'private-projection.json');
  await mkdir(root);
  const runMeta=async value=>{
    await writeFile(meta,Buffer.isBuffer(value)?value:JSON.stringify(value));
    return run(meta,root);
  };
  return {root,runMeta};
}
test('explicit bundled sample file is present',()=>{
  const r=run(file('examples/metadata.json'),file('examples/synthetic-skill'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{status:'LICENSE_FILE_PRESENT'});
});
test('named license, prose, empty value and omission are not checked as files',async t=>{
  const {runMeta}=await fixture(t);
  for(const value of [{},{license:''},{license:'MIT'},{license:'Apache-2.0'},{license:'Additional terms in LICENSE.txt'}]){
    const r=await runMeta(value);
    assert.equal(r.status,0);
    assert.deepEqual(data(r),{status:'NOT_A_FILE_REFERENCE'});
  }
});
test('distinguishes missing and non-regular entries and never exposes path or bytes',async t=>{
  const {root,runMeta}=await fixture(t);
  await mkdir(join(root,'legal'));
  await mkdir(join(root,'legal','not-a-file.txt'));
  await writeFile(join(root,'legal','ordinary.txt'),Buffer.from([255,254]));
  await symlink('ordinary.txt',join(root,'legal','alias.txt'));
  await symlink('legal',join(root,'alias-folder'));
  for(const [license,status,code] of [
    ['legal/missing.txt','LICENSE_FILE_MISSING',1],
    ['legal/not-a-file.txt','LICENSE_FILE_NOT_REGULAR',1],
    ['legal/alias.txt','LICENSE_FILE_NOT_REGULAR',1],
    ['alias-folder/ordinary.txt','LICENSE_FILE_NOT_REGULAR',1],
    ['legal/ordinary.txt','LICENSE_FILE_PRESENT',0],
  ]){
    const r=await runMeta({license});
    assert.equal(r.status,code);
    assert.deepEqual(data(r),{status});
    assert.equal(r.stderr,'');
    assert.doesNotMatch(r.stdout,/legal|private|ordinary/iu);
  }
});
test('non-string, unsupported projection and oversized metadata fail closed',async t=>{
  const {runMeta}=await fixture(t);
  for(const value of [{license:17},{license:'MIT',body:'private text'},Buffer.alloc(8*1024+1,32)]){
    const r=await runMeta(value);
    assert.equal(r.status,2);
    assert.deepEqual(data(r),{status:'INVALID_FIXTURE'});
  }
});
