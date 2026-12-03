import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
function check(fixture:unknown, requireAllRequested=false) {
  const directory=mkdtempSync(join(tmpdir(),'subscription-cli-'));
  const fixturePath=join(directory,'fixture.json');
  try {
    writeFileSync(fixturePath,JSON.stringify(fixture));
    const args=requireAllRequested?['--require-all-requested',fixturePath]:[fixturePath];
    const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
    assert.ifError(result.error);
    assert.equal(result.signal,null);
    assert.equal(result.stderr,'');
    return result;
  } finally {
    rmSync(directory,{recursive:true,force:true});
  }
}

test('strict policy fails a dropped core notification without modifying the report',()=>{
  const fixture={capabilities:{tools:{listChanged:true}},requested:{toolsListChanged:true},honored:{}};
  const usual=check(fixture);
  const strict=check(fixture,true);
  assert.equal(usual.status,0);
  assert.equal(strict.status,1);
  assert.equal(strict.stdout,usual.stdout);
  assert.match(strict.stdout,/"severity": "warning"/);
  assert.match(strict.stdout,/"code": "REQUEST_NOT_GRANTED"/);
});

test('strict policy fails a dropped resource without exposing its URI',()=>{
  const uri='example://synthetic/private-resource';
  const result=check({capabilities:{resources:{subscribe:true}},requested:{resourceSubscriptions:[uri]},honored:{}},true);
  assert.equal(result.status,1);
  assert.match(result.stdout,/"code": "REQUEST_NOT_GRANTED"/);
  assert.doesNotMatch(result.stdout,/private-resource/);
});

test('strict policy leaves unknown extension warnings alone',()=>{
  const result=check({capabilities:{},requested:{syntheticExtension:true},honored:{}},true);
  assert.equal(result.status,0);
  assert.match(result.stdout,/"code": "UNSUPPORTED_EXTENSION_FILTER"/);
});

test('strict policy preserves invalid input and unsupported grant exit statuses',()=>{
  const invalid=check({capabilities:{},requested:{toolsListChanged:'bad'},honored:{}},true);
  assert.equal(invalid.status,2);
  assert.match(invalid.stdout,/"code": "INVALID_FIXTURE"/);
  const unsupported=check({capabilities:{},requested:{},honored:{toolsListChanged:true}},true);
  assert.equal(unsupported.status,1);
  assert.match(unsupported.stdout,/"code": "UNSUPPORTED_GRANT"/);
});
