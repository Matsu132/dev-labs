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
const requirement=(id,required)=>({id,required});
const feature=(id,available)=>({id,available});
async function fixtures(t,requirements,features){
  const dir=await mkdtemp(join(tmpdir(),'skill-feature-compare-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const a=join(dir,'private-requirements.json'),b=join(dir,'private-features.json');
  await writeFile(a,JSON.stringify({requirements}));
  await writeFile(b,Buffer.isBuffer(features)?features:JSON.stringify({features}));
  return run(a,b);
}
test('optional unavailable or unrecorded rows do not fail the clean sample',()=>{
  const r=run(file('examples/requirements.json'),file('examples/features.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{allRequiredSupported:true,outcomes:[
    {index:0,featureIndex:1,requirement:'REQUIRED',status:'SUPPORTED'},
    {index:1,featureIndex:0,requirement:'OPTIONAL',status:'UNSUPPORTED'},
    {index:2,featureIndex:null,requirement:'OPTIONAL',status:'UNRECORDED'},
  ]});
});
test('required unsupported and unrecorded are distinct, optional supported is still optional',async t=>{
  const r=await fixtures(t,[requirement('private-not-present',true),requirement('private-no',true),requirement('private-optional',false)],
    [feature('private-no',false),feature('private-optional',true),feature('unrelated-extra',true)]);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{allRequiredSupported:false,outcomes:[
    {index:0,featureIndex:null,requirement:'REQUIRED',status:'UNRECORDED'},
    {index:1,featureIndex:0,requirement:'REQUIRED',status:'UNSUPPORTED'},
    {index:2,featureIndex:1,requirement:'OPTIONAL',status:'SUPPORTED'},
  ]});
  assert.doesNotMatch(r.stdout,/private|unrelated/iu);
});
test('IDs use exact case matching and an empty required set is vacuously supported',async t=>{
  const r=await fixtures(t,[requirement('cards',true)],[feature('Cards',true)]);
  assert.equal(r.status,1);
  assert.equal(data(r).outcomes[0].status,'UNRECORDED');
  const blank=await fixtures(t,[],[feature('any',false)]);
  assert.equal(blank.status,0);
  assert.deepEqual(data(blank),{allRequiredSupported:true,outcomes:[]});
});
test('duplicates, non-Boolean or oversized rows produce only a fixed error and side',async t=>{
  const a=await fixtures(t,[requirement('one',true),requirement('one',false)],[]);
  assert.equal(a.status,2);
  assert.deepEqual(data(a),{code:'INVALID_FIXTURE',side:'requirements'});
  for(const entries of [[feature('one',true),feature('one',false)],[feature('one',null)],Buffer.alloc(256*1024+1,32)]){
    const r=await fixtures(t,[],entries);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{code:'INVALID_FIXTURE',side:'features'});
  }
});
