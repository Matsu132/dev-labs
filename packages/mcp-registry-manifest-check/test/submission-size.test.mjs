import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {measureSubmission} from '../submission-size.mjs';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));

test('observes nested UTF-8 boundaries without returning submitted text', () => {
  for (const [suffix, bytes] of [['',4095],['a',4096],['ab',4097]]) {
    const runtimeHint = '日'.repeat(1365) + suffix;
    const value = {packages: [{runtimeHint, arbitraryKey: 'fake-private-value'}]};
    const size = measureSubmission(value, 8000);
    assert.deepEqual(size.coveredFields, [{group:'packages',field:'runtimeHint',index:0,
      codePoints:1365+suffix.length,utf8Bytes:bytes,overLimit:bytes>4096}]);
    assert.equal(size.registryAcceptance, 'not-checked');
    assert.doesNotMatch(JSON.stringify(size), /日|arbitraryKey|fake-private-value/);
  }
});

test('compact whole-record estimate reports its own boundary and never decides acceptance', () => {
  const overhead = Buffer.byteLength(JSON.stringify({probe:''}));
  for (const delta of [-1,0,1]) {
    const bytes = 131072+delta;
    const size = measureSubmission({probe:'a'.repeat(bytes-overhead)}, bytes+40);
    assert.deepEqual(size.compactJsonEstimate,{utf8Bytes:bytes,registryLimitBytes:131072});
    assert.equal(size.inputBytes,bytes+40);
    assert.equal(size.registryAcceptance,'not-checked');
  }
});

test('measurement is opt-in and distinguishes input whitespace from compact serialization', t => {
  const root = mkdtempSync(join(tmpdir(),'registry-size-demo-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const fixture = {name:'io.github.demo/screen',description:'例',version:'1.0.0',
    remotes:[{type:'streamable-http',url:'https://example.org/mcp'}]};
  const target = join(root,'server.json');
  const raw = JSON.stringify(fixture,null,2)+'\n';
  writeFileSync(target,raw);
  const run = (...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args,target],{encoding:'utf8'}));
  const regular = run();
  const opted = run('--measure-submission');
  assert.deepEqual(regular,{findings:[]});
  assert.deepEqual(opted.findings,regular.findings);
  assert.equal(opted.size.inputBytes,Buffer.byteLength(raw));
  assert.equal(opted.size.compactJsonEstimate.utf8Bytes,Buffer.byteLength(JSON.stringify(fixture)));
  assert.doesNotMatch(JSON.stringify(opted), /example\.org/);
});

test('reports a real source array index and caps the optional output', () => {
  const value = {remotes: [null, ...Array.from({length: 70}, () => ({url:'https://example.org/mcp'}))]};
  const size = measureSubmission(value, 4096);
  assert.equal(size.coveredFields[0].index,1);
  assert.equal(size.coveredFields.length,64);
  assert.equal(size.omittedFields,6);
});
