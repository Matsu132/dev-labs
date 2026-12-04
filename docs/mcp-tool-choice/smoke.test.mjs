import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
const collision='packages/mcp-catalog-collision-check/cli.mjs';
const editorial='packages/mcp-tool-description-check/dist/cli.mjs';
function codes(cli,exit,...names){
  const result=spawnSync(process.execPath,[cli,...names.map(fixture)],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,exit,result.stderr||result.stdout);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout).findings.map(f=>f.code).sort();
}
test('the two saved catalogs initially collide in exact name and normalized description',()=>{
  assert.deepEqual(codes(collision,1,'before-preview','before-check'),['CROSS_CATALOG_NAME','IDENTICAL_DESCRIPTION']);
  assert.deepEqual(codes(collision,0,'after-preview','after-check'),[]);
});
test('the existing editorial checker reports weak usage descriptions without running the tools',()=>{
  for(const name of ['preview','check']){
    assert.deepEqual(codes(editorial,1,'before-'+name),['NO_USAGE_CUE','SHORT_TOOL_DESCRIPTION']);
    assert.deepEqual(codes(editorial,0,'after-'+name),[]);
    assert.deepEqual(read('before-'+name).tools[0].inputSchema,read('after-'+name).tools[0].inputSchema);
  }
});
