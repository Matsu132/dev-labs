import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=path=>spawnSync(process.execPath,[file('src/cli.mjs'),path],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout).findings;
const entry=(path,kind='file')=>({path,kind});
async function fixture(t,entries){
  const dir=await mkdtemp(join(tmpdir(),'skill-path-projection-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'private-inventory.json');
  await writeFile(path,Buffer.isBuffer(entries)?entries:JSON.stringify({entries}));
  return run(path);
}
test('unique namespaces and unequal ASCII-only folded Unicode rows pass',()=>{
  const r=run(file('examples/clean.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});
test('reports distinct file, directory, and mixed collisions by input positions',async t=>{
  const r=await fixture(t,[
    entry('private/Guide.md'),entry('private/guide.md'),entry('Private/About.md'),
    entry('assets/cover'),entry('assets/Cover','directory'),
    entry('unrelated/GUIDE.md'),entry('private'),
  ]);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[
    {code:'FILE_CASE_COLLISION',index:1,segment:1,firstIndex:0},
    {code:'DIRECTORY_CASE_COLLISION',index:2,segment:0,firstIndex:0},
    {code:'FILE_DIRECTORY_COLLISION',index:4,segment:1,firstIndex:3},
    {code:'FILE_DIRECTORY_COLLISION',index:6,segment:0,firstIndex:0},
  ]);
  assert.doesNotMatch(r.stdout,/private|guide|cover/u);
});
test('reports empty directories and does not re-report the same inferred alias',async t=>{
  const r=await fixture(t,[entry('Docs','directory'),entry('docs','directory'),entry('docs/one.md'),entry('Docs/ONE.md')]);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'DIRECTORY_CASE_COLLISION',index:1,segment:0,firstIndex:0}]);
});
test('malformed or oversized fixtures fail closed with no values or paths',async t=>{
  for(const value of [[entry('folder//note.md')],[entry('folder/./note.md')],[entry('/abs')],[entry('name','unknown')],
    Array(2001).fill(entry('sample')),Buffer.alloc(256*1024+1,32)]){
    const r=await fixture(t,value);
    assert.equal(r.status,2);
    assert.deepEqual(data(r),[{code:'INVALID_FIXTURE'}]);
    assert.equal(r.stderr,'');
  }
});
