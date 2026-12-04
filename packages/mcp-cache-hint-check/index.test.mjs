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
const row=(result,method='tools/list',version='2026-07-28')=>({version,method,response:{result:{resultType:'complete',...result}}});
const fixture=responses=>({responses});
test('all five methods accept valid hints including zero and fractional duration',()=>{
 const rows=['tools/list','prompts/list','resources/list','resources/templates/list','resources/read'].map((m,i)=>row({ttlMs:i*0.5,cacheScope:i%2?'private':'public'},m));
 assert.deepEqual(run(fixture(rows)),[0,{findings:[]}]);
});
test('missing notes are distinct from invalid values and read from result not meta',()=>{
 assert.deepEqual(run(fixture([row({_meta:{ttlMs:0,cacheScope:'private'}})])),[0,{findings:[
  {code:'MISSING_TTL',index:0,level:'note'},{code:'MISSING_CACHE_SCOPE',index:0,level:'note'},
 ]}]);
 assert.deepEqual(run(fixture([row({ttlMs:0,cacheScope:'private'}),row({ttlMs:-1,cacheScope:'synthetic-private-marker'}),row({ttlMs:'0',cacheScope:'public'})])),[1,{findings:[
  {code:'INVALID_TTL',index:1,level:'error'},{code:'INVALID_CACHE_SCOPE',index:1,level:'error'},
  {code:'INVALID_TTL',index:2,level:'error'},
 ]}]);
});
test('legacy, discovery, protocol errors and interim responses are not inspected',()=>{
 assert.deepEqual(run(fixture([
  row({ttlMs:-1},'tools/list','2025-11-25'),row({},'server/discover'),
  row({resultType:'input_required'}),{version:'2026-07-28',method:'tools/list',response:{error:{code:-32602,message:'private'}}},
 ])),[0,{findings:[]}]);
});
test('unrecognized version and malformed envelope have distinct outcomes',()=>{
 assert.deepEqual(run(fixture([row({},'tools/list','future')])),[0,{findings:[{code:'UNSUPPORTED_VERSION',index:0,level:'note'}]}]);
 assert.deepEqual(run(fixture([{version:'2026-07-28',method:'tools/list',response:{}}])),[1,{findings:[{code:'INVALID_RESPONSE',index:0,level:'error'}]}]);
 assert.deepEqual(run(fixture(Array(513).fill(row({})))),[2,{code:'INVALID_INPUT'}]);
});
