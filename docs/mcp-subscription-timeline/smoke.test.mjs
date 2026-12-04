import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const cli='packages/mcp-subscription-contract-check/dist/src/combined-cli.js';
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
function check(name,exit,expected){
  const result=spawnSync(process.execPath,[cli,fixture(name)],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,exit,result.stderr);
  assert.equal(result.stderr,'');
  assert.deepEqual(JSON.parse(result.stdout),{findings:expected});
}
const missing={code:'REQUEST_NOT_GRANTED',row:null};
test('largest grant, narrow grant, and delivery outside it produce different results',()=>{
  check('full',0,[]);
  check('narrow',0,[missing]);
  check('outside-grant',1,[missing,{code:'EVENT_NOT_HONORED',row:2}]);
});
test('all three fixtures keep the request and acknowledgement ordering fixed',()=>{
  const full=read('full'),narrow=read('narrow'),outside=read('outside-grant');
  assert.deepEqual(narrow,{...full,honored:{toolsListChanged:true},rows:full.rows.slice(0,2)});
  assert.deepEqual(outside,{...narrow,rows:full.rows});
  assert.deepEqual(full.rows[0],{kind:'acknowledgment',subscriptionId:full.requestId});
});
