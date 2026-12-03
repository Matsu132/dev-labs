import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
function file(t,body) {
  const root=mkdtempSync(join(tmpdir(),'actions-baseline-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const path=join(root,'PRIVATE-FILE');
  writeFileSync(path,body);
  return path;
}
function check(t,input,exitCode) {
  const result=run(file(t,JSON.stringify(input)));
  assert.equal(result.status,exitCode,result.stderr);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/PRIVATE-|example\.invalid/);
  return JSON.parse(result.stdout).findings;
}
const finding=(code,path)=>({code,path});

test('CLI distinguishes immutable IDs, first-party names, and local references', t=>{
  assert.deepEqual(check(t,{permissions:{},jobs:{sample:{steps:[
    {uses:'synthetic-owner/inert-action@'+'f'.repeat(40)},
    {uses:'AcTiOnS/example-only@mutable'}, {uses:'github/example-only@mutable'}, {uses:'./placeholder'},
  ]}}},0),[]);
  assert.deepEqual(check(t,{permissions:{contents:'read'},jobs:{'PRIVATE-JOB':{steps:[
    {uses:'synthetic-owner/PRIVATE-ACTION@tag'}, {uses:'actions-extra/placeholder@abc1234'},
    {uses:'docker://example.invalid/placeholder:tag'},
  ]},call:{uses:'synthetic-owner/placeholder/.github/workflows/inert.yml@branch'}}},1),[
    finding('ACTION_REF_NOT_PINNED','/jobs/0/steps/0/uses'),
    finding('ACTION_REF_NOT_PINNED','/jobs/0/steps/1/uses'),
    finding('ACTION_REF_NOT_PINNED','/jobs/1/uses'),
  ]);
});

test('CLI reports defaults per job and reports broad permissions at declaration',t=>{
  assert.deepEqual(check(t,{jobs:{a:{},b:{permissions:{}},c:{permissions:'write-all'}}},1),[
    finding('TOKEN_PERMISSIONS_MISSING','/jobs/0/permissions'),
    finding('TOKEN_WRITE_ALL','/jobs/2/permissions'),
  ]);
  assert.deepEqual(check(t,{permissions:'write-all',jobs:{a:{permissions:'read-all'},b:{}}},1),[
    finding('TOKEN_WRITE_ALL','/permissions'),
  ]);
});

test('CLI identifies direct PR head on target without interpreting any script',t=>{
  const path='/jobs/0/steps/0/with/ref';
  for (const on of ['pull_request_target',['push','pull_request_target'],{pull_request_target:null}]) {
    assert.deepEqual(check(t,{on,permissions:{},jobs:{sample:{steps:[
      {uses:'actions/checkout@inert-placeholder',with:{ref:'refs/pull/123/head'}},
    ]}}},1),[finding('TARGET_CHECKOUT_PR_HEAD',path)]);
  }
  assert.deepEqual(check(t,{on:'pull_request',permissions:{},jobs:{sample:{steps:[
    {uses:'actions/checkout@inert-placeholder',with:{ref:'refs/pull/123/head'}},
    {run:'PRIVATE-INERT-MARKER'},
  ]}}},0),[]);
});

test('CLI refuses malformed or oversized input without echoing it',t=>{
  const malformed=run(file(t,'PRIVATE-INVALID-JSON'));
  assert.equal(malformed.status,2);
  assert.equal(malformed.stderr,'{"code":"INPUT_JSON"}\n');
  const oversized=run(file(t,' '.repeat(262145)));
  assert.equal(oversized.status,2);
  assert.equal(oversized.stderr,'{"code":"INPUT_LIMIT"}\n');
});
