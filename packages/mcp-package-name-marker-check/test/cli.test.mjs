import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const name = 'invalid.example/sample-mcp';
const wrong = 'invalid.example/other-mcp';
const label = 'io.modelcontextprotocol.server.name';
const server = JSON.stringify({name,packages:['npm','pypi','oci'].map(registryType=>({registryType}))});

function run(t, kind, metadata, manifest = server) {
  const dir = mkdtempSync(join(tmpdir(),'marker-check-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a = join(dir,'server.json'), b = join(dir,'saved');
  writeFileSync(a,manifest);
  writeFileSync(b,metadata);
  const r = spawnSync(process.execPath,[cli,kind,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  assert.ok(!r.stdout.includes(name));
  assert.ok(!r.stdout.includes(wrong));
  return {status:r.status,...JSON.parse(r.stdout)};
}

test('matches all documented stored marker locations', t => {
  for (const [kind,text] of [
    ['npm',JSON.stringify({mcpName:name})],
    ['pypi','mcp-name: '+name+'\r\n'],
    ['pypi','heading\n<!-- mcp-name: '+name+' -->\n'],
    ['oci',JSON.stringify({config:{Labels:{[label]:name}}})]
  ]) assert.deepEqual(run(t,kind,text),{status:0,findings:[]});
});
test('recognizes absence, malformed marker, and exact mismatch separately', t => {
  assert.deepEqual(run(t,'npm',JSON.stringify({mcpName:wrong})),{status:1,findings:[{code:'NAME_MARKER_MISMATCH'}]});
  assert.deepEqual(run(t,'pypi','mcp-name: '+name+'.\n'),{status:1,findings:[{code:'INVALID_NAME_MARKER'}]});
  assert.deepEqual(run(t,'oci',JSON.stringify({config:{},annotations:{[label]:name}})),{status:1,findings:[{code:'NAME_MARKER_MISSING'}]});
});
test('counts duplicate text markers and refuses duplicate JSON property aliases', t => {
  assert.deepEqual(run(t,'pypi','mcp-name: '+name+'\n<!--mcp-name: '+name+'-->'),{status:1,findings:[{code:'DUPLICATE_NAME_MARKER',count:2}]});
  assert.deepEqual(run(t,'npm','{"mcpName":"'+wrong+'","mcp\\u004eame":"'+name+'"}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'metadata'});
  assert.deepEqual(run(t,'oci','{"config":{"Labels":{"'+label+'":"'+wrong+'","'+label+'":"'+name+'"}}}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'metadata'});
  assert.deepEqual(run(t,'npm',JSON.stringify({mcpName:name, note:'"mcpName":', items:[{note:'a'},{note:'b'}]})),{status:0,findings:[]});
});
test('refuses unsupported types, undeclared channels and mistyped configs', t => {
  assert.deepEqual(run(t,'mcpb','ignored'),{status:2,code:'UNSUPPORTED_PACKAGE_TYPE'});
  assert.deepEqual(run(t,'npm','{}',JSON.stringify({name,packages:[{registryType:'oci'}]})),{status:2,code:'PACKAGE_TYPE_NOT_DECLARED'});
  assert.deepEqual(run(t,'oci','{"config":{"Labels":[]}}'),{status:2,code:'INVALID_OCI_CONFIG'});
  assert.deepEqual(run(t,'oci',''),{status:2,code:'INVALID_JSON',input:'metadata'});
});
test('rejects bounded malformed or oversized files and excessive JSON nesting',t=>{
  assert.deepEqual(run(t,'pypi','x'.repeat(131073)),{status:2,code:'INVALID_INPUT'});
  assert.deepEqual(run(t,'npm',Buffer.from([255])),{status:2,code:'INVALID_INPUT'});
  assert.deepEqual(run(t,'npm','['.repeat(65)+'0'+']'.repeat(65)),{status:2,code:'JSON_NESTING_LIMIT',input:'metadata'});
});
