import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=path=>spawnSync(process.execPath,[file('src/cli.mjs'),path],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout);
const row=(eval_id,configuration,run_number,passed,total)=>({eval_id,configuration,run_number,
  result:{passed,failed:total-passed,total},notes:['private note']});
async function fixture(t,runs){
  const dir=await mkdtemp(join(tmpdir(),'skill-repeat-outcomes-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const name=join(dir,'private-benchmark.json');
  await writeFile(name,Buffer.isBuffer(runs)?runs:JSON.stringify({runs}));
  return run(name);
}
const group=(index,status,passed,failed,unscored,ambiguousRows=0)=>({index,status,counts:{passed,failed,unscored,ambiguousRows}});

test('mixed sample counts ordered trials without statistical claims',()=>{
  const r=run(file('examples/sample.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{groups:[group(0,'MIXED',1,1,0)],findings:[]});
});
test('exact same eval ID with different configuration remains separate',async t=>{
  const r=await fixture(t,[
    row(17,'private-one',1,2,2),row(17,'private-two',1,0,2),
    row(17,'private-one',2,1,1),row(17,'private-two',2,1,2),
    row(18,'private-one',1,1,1),row(18,'private-one',2,0,0),row(19,'private-one',1,0,0),
  ]);
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{groups:[
    group(0,'ALL_PASSED',2,0,0),group(1,'ALL_FAILED',0,2,0),
    group(4,'SINGLE_SCORED_RUN',1,0,1),group(6,'UNSCORED',0,0,1),
  ],findings:[]});
  assert.doesNotMatch(r.stdout,/private|configuration|notes/iu);
});
test('duplicate trial rows are all excluded and findings include each ambiguous ordinal',async t=>{
  const r=await fixture(t,[
    row(1,'a',1,1,1),row(1,'a',1,0,1),row(1,'a',2,1,1),
    row(2,'a',1,1,1),row(2,'a',1,1,1),
  ]);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),{groups:[group(0,'SINGLE_SCORED_RUN',1,0,0,2),group(3,'AMBIGUOUS_ONLY',0,0,0,2)],
    findings:[0,1,3,4].map(index=>({code:'DUPLICATE_TRIAL',index}))});
});
test('malformed counts and oversized fixtures produce no partial aggregation',async t=>{
  for(const input of [[{...row(1,'a',1,1,1),result:{passed:1,failed:1,total:1}}],
    [row(1,'a',0.5,1,1)],Buffer.alloc(512*1024+1,32)]){
    const r=await fixture(t,input);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{groups:[],findings:[{code:'INVALID_FIXTURE'}]});
  }
});
