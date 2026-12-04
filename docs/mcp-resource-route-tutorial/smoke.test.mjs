import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const cli='packages/mcp-resource-route-check/dist/src/cli.js';
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));

function findings(name){
  const result=spawnSync(process.execPath,[cli,fixture(name)],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,1,result.stderr);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/tutorial\.invalid/);
  return JSON.parse(result.stdout).findings;
}

test('one saved catalog illustrates static precedence, a unique template, and ambiguity',()=>{
  assert.deepEqual(findings('routes'),[
    {code:'OVERLAPPING_TEMPLATES',routes:[0,1]},
    {code:'STATIC_RESOURCE_PRECEDES_TEMPLATE',staticResource:0,routes:[0]},
    {code:'AMBIGUOUS_SAMPLE',sample:2,routes:[0,1]},
  ]);
});

test('changing only the overlapping declaration removes its findings on the same samples',()=>{
  const initial=read('routes'),updated=read('repaired');
  assert.deepEqual(updated,{...initial,templates:[initial.templates[0],'app://tutorial.invalid/teams/{kind}']});
  assert.deepEqual(findings('repaired'),[
    {code:'STATIC_RESOURCE_PRECEDES_TEMPLATE',staticResource:0,routes:[0]},
  ]);
});
