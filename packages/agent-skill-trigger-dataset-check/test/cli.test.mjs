import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm,symlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=fixture=>spawnSync(process.execPath,[file('src/cli.mjs'),fixture],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout).findings;
const label=(query,should_trigger)=>({query,should_trigger});
async function fixture(t,input){
  const root=await mkdtemp(join(tmpdir(),'skill-dataset-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const filename=join(root,'private-fixture.json');
  await writeFile(filename,Buffer.isBuffer(input)?input:JSON.stringify(input));
  return filename;
}
test('balanced distinct synthetic cases pass through CLI',()=>{
  const r=run(file('examples/clean.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});
test('exact matches, normalized-only matches and opposite labels are distinct and redacted',async t=>{
  const r=run(await fixture(t,{train:[
    label('Private Exact',true),label('PRIVATE   Variant',true),label('only train negative',false),
  ],held_out:[
    label('Private Exact',false),label('private\tvariant ',true),label('unique held-out negative',false),
  ]}));
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[
    {code:'EXACT_CROSS_PARTITION',partition:'train',index:0},
    {code:'CONFLICTING_LABEL',partition:'train',index:0},
    {code:'NORMALIZED_CROSS_PARTITION',partition:'train',index:1},
    {code:'EXACT_CROSS_PARTITION',partition:'held_out',index:0},
    {code:'CONFLICTING_LABEL',partition:'held_out',index:0},
    {code:'NORMALIZED_CROSS_PARTITION',partition:'held_out',index:1},
  ]);
  assert.doesNotMatch(r.stdout,/private|variant|negative/iu);
  assert.equal(r.stderr,'');
});
test('contradictory labels within one partition and absent classes are detected',async t=>{
  const r=run(await fixture(t,{train:[label('Count notes',true),label(' count notes ',false)],held_out:[]}));
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[
    {code:'CONFLICTING_LABEL',partition:'train',index:0},
    {code:'CONFLICTING_LABEL',partition:'train',index:1},
    {code:'MISSING_POSITIVE',partition:'held_out',index:null},
    {code:'MISSING_NEGATIVE',partition:'held_out',index:null},
  ]);
});
test('semantically related nonidentical text and same-label within-split repeats are not guessed',async t=>{
  const r=run(await fixture(t,{train:[
    label('Count notes',true),label('Count notes',true),label('Write a heading',false),
  ],held_out:[label('Count how many notes there are',true),label('Format a heading',false)]}));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});
test('invalid shape, file bounds, and symbolic links report only a stable error',async t=>{
  const invalid={code:'INVALID_FIXTURE',partition:null,index:null};
  for(const value of [
    {train:[]},{train:[label('sample',1)],held_out:[]},{train:[label(' \t',true)],held_out:[]},
    {train:Array(513).fill(label('sample',true)),held_out:[]},Buffer.alloc(512*1024+1,32),Buffer.from([255]),
  ]){
    const r=run(await fixture(t,value));
    assert.equal(r.status,2);
    assert.deepEqual(data(r),[invalid]);
  }
  const target=await fixture(t,{train:[],held_out:[]});
  await symlink(target,target+'.symlink');
  const r=run(target+'.symlink');
  assert.equal(r.status,2);
  assert.deepEqual(data(r),[invalid]);
});
