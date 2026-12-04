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
const f=(client,server)=>({version:'2026-07-28',client,server});
test('empty settings declare support, and common and one-sided are distinct',()=>{
 assert.deepEqual(run(f({extensions:{'com.example/shared':{},'com.example/client':{}}},
  {extensions:{'com.example/server':{},'com.example/shared':{synthetic:true}}})),[0,{observations:[
  {code:'EXTENSION_DECLARED_BY_BOTH',clientIndex:0,serverIndex:1},
  {code:'EXTENSION_CLIENT_ONLY',clientIndex:1},{code:'EXTENSION_SERVER_ONLY',serverIndex:0},
 ]}]);
});
test('no advertised map is allowed and identities compare exactly',()=>{
 assert.deepEqual(run(f({},{})),[0,{observations:[]}]);
 assert.deepEqual(run(f({extensions:{'com.example/Sample':{}}},{extensions:{'com.example/sample':{}}})),[0,{observations:[
  {code:'EXTENSION_CLIENT_ONLY',clientIndex:0},{code:'EXTENSION_SERVER_ONLY',serverIndex:0},
 ]}]);
});
test('missing prefix and invalid shape remain distinct and redacted',()=>{
 assert.deepEqual(run(f({extensions:{'private-marker':{},'com.example/bad.':{},'com.example/shared':null}},
  {extensions:{'com.example/shared':{}}})),[1,{observations:[
  {code:'EXTENSION_PREFIX_REQUIRED',side:'client',index:0},
  {code:'INVALID_EXTENSION_IDENTIFIER',side:'client',index:1},
  {code:'INVALID_EXTENSION_SETTINGS',side:'client',index:2},
 ]}]);
});
test('invalid map, revision and bounds fail with one fixed code',()=>{
 assert.deepEqual(run(f({extensions:[]},{})),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run({...f({},{}),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f({extensions:Object.fromEntries(Array.from({length:257},(_,i)=>['com.example/name'+i,{}]))},{})),[2,{code:'INVALID_INPUT'}]);
});
