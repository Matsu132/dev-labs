import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
function run(rows){
 const dir=mkdtempSync(join(tmpdir(),'mcp-progress-'));
 try{
  const path=join(dir,'in.json');
  writeFileSync(path,JSON.stringify(rows));
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),path],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const f=rows=>({version:'2026-07-28',rows});
const row=(catalogSize,basis,count)=>({catalogSize,measurement:{basis,count}});
const get=(code,index,level='note')=>({code,index,level});
test('raw-byte measurements match including zero, and differences fail',()=>{
 assert.deepEqual(run(f([row(0,'raw_bytes',0),row(2,'raw_bytes',2),row(2,'raw_bytes',3)])),[1,{observations:[
  get('RESOURCE_SIZE_MATCH',0),get('RESOURCE_SIZE_MATCH',1),get('RESOURCE_SIZE_MISMATCH',2,'error'),
 ]}]);
});
test('unrecorded measurements and known incompatible bases differ',()=>{
 assert.deepEqual(run(f([{catalogSize:0},row(12,'encoded_bytes',12),row(4,'characters',4),row(5,'tokens',5),{measurement:{basis:'raw_bytes',count:0}}])),[0,{observations:[
  get('MEASUREMENT_NOT_RECORDED',0),get('MEASUREMENT_BASIS_INCOMPARABLE',1),get('MEASUREMENT_BASIS_INCOMPARABLE',2),
  get('MEASUREMENT_BASIS_INCOMPARABLE',3),get('CATALOG_SIZE_NOT_DECLARED',4),
 ]}]);
});
test('invalid counts and unknown basis have fixed redacted codes',()=>{
 assert.deepEqual(run(f([row(-1,'raw_bytes',1),row(1,'raw_bytes',0.5),row(1,'private-marker',1),row(2,'raw_bytes',2**53)])),[1,{observations:[
  get('INVALID_CATALOG_SIZE',0,'error'),get('INVALID_MEASUREMENT',1,'error'),
  get('INVALID_MEASUREMENT',2,'error'),get('INVALID_MEASUREMENT',3,'error'),
 ]}]);
});
test('raw content, URI and oversized fixtures are outside input contract',()=>{
 assert.deepEqual(run(f([{catalogSize:0,uri:'app://inert'}])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(513).fill({catalogSize:0}))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run({...f([{catalogSize:0}]),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
});
