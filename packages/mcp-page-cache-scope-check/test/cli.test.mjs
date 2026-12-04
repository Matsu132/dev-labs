import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const example=name=>fileURLToPath(new URL('../examples/'+name+'.json',import.meta.url));
const run=path=>spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
const fixture=()=>JSON.parse(readFileSync(example('scope-changed'),'utf8'));
function local(t,value){
  const root=mkdtempSync(join(tmpdir(),'page-cache-scope-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const p=join(root,'PRIVATE-FILE');
  writeFileSync(p,typeof value==='string'?value:JSON.stringify(value));
  return run(p);
}
function findings(result,status){
  assert.equal(result.status,status,result.stderr);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/PRIVATE|public|private|30000/);
  return JSON.parse(result.stdout).findings;
}
const finding=(code,path,severity='error')=>({code,path,severity});

test('both valid scope directions are detected; either saved page is valid alone',t=>{
  const changed=fixture();
  assert.deepEqual(findings(run(example('consistent')),0),[]);
  assert.deepEqual(findings(run(example('scope-changed')),1),[finding('CACHE_SCOPE_CHANGED','/pages/1/cacheScope')]);
  for(const value of changed.pages)assert.deepEqual(findings(local(t,{...changed,pages:[value]}),0),[]);
  changed.pages.reverse();
  assert.deepEqual(findings(local(t,changed),1),[finding('CACHE_SCOPE_CHANGED','/pages/1/cacheScope')]);
});
test('TTL drift is a separate warning even when a TTL is zero',t=>{
  const f=fixture();
  f.pages=[{cacheScope:'private',ttlMs:0},{cacheScope:'private',ttlMs:1.5}];
  assert.deepEqual(findings(local(t,f),0),[finding('CACHE_TTL_CHANGED','/pages/1/ttlMs','warning')]);
});
test('missing and invalid hints are not interpreted as scope or TTL transitions',t=>{
  const f=fixture();
  f.pages=[{cacheScope:'private'},{ttlMs:0},{cacheScope:'PRIVATE-WRONG',ttlMs:-1},{cacheScope:'private',ttlMs:0}];
  assert.deepEqual(findings(local(t,f),1),[
    finding('CACHE_TTL_MISSING','/pages/0/ttlMs'),finding('CACHE_SCOPE_MISSING','/pages/1/cacheScope'),
    finding('CACHE_SCOPE_INVALID','/pages/2/cacheScope'),finding('CACHE_TTL_INVALID','/pages/2/ttlMs'),
  ]);
});
test('revision, list method and explicit same-collection assertion gate comparisons',t=>{
  const f=fixture();
  f.protocolVersion='2025-11-25';f.method='resources/read';f.sameCollection=false;
  assert.deepEqual(findings(local(t,f),1),[
    finding('PROTOCOL_VERSION','/protocolVersion'),finding('COLLECTION_METHOD','/method'),
    finding('COLLECTION_ATTESTATION','/sameCollection'),
  ]);
  const hints=fixture();
  hints.pages[0].extra='PRIVATE-VALUE';
  assert.deepEqual(findings(local(t,hints),1),[finding('PAGE_SHAPE','/pages/0')]);
});
test('file and page bounds are enforced',t=>{
  assert.deepEqual(findings(local(t,{...fixture(),pages:Array(101).fill({})}),1),[finding('PAGES_SHAPE','/pages')]);
  const r=local(t,' '.repeat(262145));
  assert.equal(r.status,2);
  assert.equal(r.stderr,'{"code":"INPUT_LIMIT"}\n');
});
