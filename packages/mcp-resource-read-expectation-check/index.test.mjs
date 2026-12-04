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
const version='2026-07-28',legacy='2025-11-25';
const success=(expected,contentsCount,v=version)=>({version:v,expected,outcome:{verdict:'success',contentsCount}});
const error=(expected,code,v=version)=>({version:v,expected,outcome:{verdict:'error',code}});
const f=cases=>({cases});
test('a present empty response passes, and each known revision has its documented code',()=>{
 assert.deepEqual(run(f([success('present',0),success('present',0,legacy),error('absent',-32602),error('absent',-32002,legacy)])),[0,{findings:[]}]);
});
test('absent empty and ordinary success are distinct; existing error is not treated as absence',()=>{
 assert.deepEqual(run(f([success('absent',0),success('absent',1),error('present',-32602)])),[1,{findings:[
  {code:'ABSENT_RETURNED_EMPTY_SUCCESS',index:0},{code:'ABSENT_RETURNED_SUCCESS',index:1},{code:'PRESENT_RETURNED_ERROR',index:2},
 ]}]);
});
test('other revision and unrelated errors are distinct without leaking codes',()=>{
 assert.deepEqual(run(f([error('absent',-32002),error('absent',-32602,legacy),error('absent',-32603)])),[1,{findings:[
  {code:'OTHER_REVISION_NOT_FOUND_CODE',index:0},{code:'OTHER_REVISION_NOT_FOUND_CODE',index:1},{code:'UNEXPECTED_ABSENT_ERROR',index:2},
 ]}]);
});
test('malformed containers, unsupported versions and raw body fields are rejected',()=>{
 const case1=success('present',0);
 assert.deepEqual(run(f([{...case1,outcome:{...case1.outcome,contents:['private-marker']}}])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f([success('present',0,'future')])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(513).fill(case1))),[2,{code:'INVALID_INPUT'}]);
});
