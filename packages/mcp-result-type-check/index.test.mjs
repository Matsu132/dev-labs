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
const modern='2026-07-28',legacy='2025-11-25';
const row=(resultType,version=modern)=>({version,response:{result:{resultType}}});
const f=(rows,recognizedExtensionTypes)=>({rows,recognizedExtensionTypes});
test('core and explicitly recognized extension tags pass',()=>{
 assert.deepEqual(run(f([row('complete'),row('input_required'),row('com.example/test')],['com.example/test'])),[0,{findings:[]}]);
});
test('legacy omitted as note differs from modern missing and unknown explicit type',()=>{
 assert.deepEqual(run(f([row(undefined,legacy),row(undefined),row('private-marker'),row(null)])),[1,{findings:[
  {code:'LEGACY_IMPLICIT_COMPLETE',index:0,level:'note'},{code:'MISSING_MODERN_RESULT_TYPE',index:1,level:'error'},
  {code:'UNRECOGNIZED_RESULT_TYPE',index:2,level:'error'},{code:'INVALID_RESULT_TYPE',index:3,level:'error'},
 ]}]);
 assert.deepEqual(run(f([row(undefined,legacy)])),[0,{findings:[{code:'LEGACY_IMPLICIT_COMPLETE',index:0,level:'note'}]}]);
});
test('raw discriminator is checked at result level and extra body is rejected',()=>{
 assert.deepEqual(run(f([{version:modern,response:{result:{resultType:'complete',content:['private-marker']}}},{version:modern,response:{resultType:'complete',result:{}}}])),[1,{findings:[
  {code:'INVALID_SUCCESS_SHAPE',index:0,level:'error'},{code:'INVALID_SUCCESS_SHAPE',index:1,level:'error'},
 ]}]);
});
test('ambiguous extension lists and unsupported revisions return fixed invalid input',()=>{
 assert.deepEqual(run(f([row('complete')],['complete'])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f([row('complete','2099-01-01')])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(513).fill(row('complete')))),[2,{code:'INVALID_INPUT'}]);
});
