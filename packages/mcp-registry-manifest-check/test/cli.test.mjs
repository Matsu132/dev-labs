import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {checkManifest, MAX_FILE_BYTES} from '../check.mjs';

const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const valid = fileURLToPath(new URL('../examples/valid.json',import.meta.url));
const invalid = fileURLToPath(new URL('../examples/invalid.json',import.meta.url));
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const codePaths = findings => findings.map(({code,path})=>[code,path]);
const good = {name:'com.example/test',description:'fixture',version:'release-2026-12',remotes:[{type:'sse',url:'https://example.invalid/mcp'}]};

test('compiled-free CLI handles valid and malformed manifest shapes with only codes and paths', () => {
  const pass = run(valid);
  assert.equal(pass.status,0,pass.stderr);
  assert.deepEqual(JSON.parse(pass.stdout),{findings:[]});
  const fail = run(invalid);
  assert.equal(fail.status,1,fail.stderr);
  assert.deepEqual(codePaths(JSON.parse(fail.stdout).findings),[
    ['SERVER_NAME','/name'],['SERVER_DESCRIPTION','/description'],['SERVER_VERSION','/version'],
    ['PACKAGE_REGISTRY_TYPE','/packages/0/registryType'],['PACKAGE_IDENTIFIER','/packages/0/identifier'],
    ['PACKAGE_VERSION','/packages/0/version'],['PACKAGE_TRANSPORT','/packages/0/transport'],
    ['REMOTE_TRANSPORT','/remotes/0/type'],['REMOTE_URL','/remotes/0/url'],
  ]);
  assert.equal(fail.stderr,'');
  assert.doesNotMatch(fail.stdout,/synthetic-/);
});

test('distinguishes missing distribution settings, wrong array types, entry objects, and HTTP package URLs', () => {
  assert.deepEqual(checkManifest(null),[{code:'MANIFEST_OBJECT',path:''}]);
  assert.deepEqual(codePaths(checkManifest({name:good.name,description:good.description,version:good.version,packages:{},remotes:null})),[
    ['DISTRIBUTION_REQUIRED',''],['PACKAGES_ARRAY','/packages'],['REMOTES_ARRAY','/remotes'],
  ]);
  assert.deepEqual(codePaths(checkManifest({...good,packages:[null,{registryType:'npm',identifier:'placeholder',transport:{type:'sse'}}],remotes:[null]})),[
    ['PACKAGE_OBJECT','/packages/0'],['PACKAGE_TRANSPORT_URL','/packages/1/transport/url'],['REMOTE_OBJECT','/remotes/0'],
  ]);
});

test('enforces Unicode description limit and rejects range syntax without requiring strict SemVer', () => {
  assert.deepEqual(checkManifest({...good,description:'🧪'.repeat(100)}),[]);
  assert.deepEqual(checkManifest({...good,description:'🧪'.repeat(101)}),[{code:'SERVER_DESCRIPTION',path:'/description'}]);
  for (const version of ['latest','^1.2.3','~1.2.3','>=1.2.3','1.x','x.2','1.*','1.2 || 2.0','1.2 - 2.0','']) {
    assert.deepEqual(checkManifest({...good,version}),[{code:'SERVER_VERSION',path:'/version'}]);
  }
  assert.deepEqual(checkManifest({...good,version:'v2.4.0-beta.1+build01'}),[]);
});

test('input handling is bounded and input failures never include paths or excerpts', t => {
  const dir = mkdtempSync(join(tmpdir(),'registry-preflight-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'private-path-marker.json');
  const document = JSON.stringify(good);
  writeFileSync(file,document+' '.repeat(MAX_FILE_BYTES-Buffer.byteLength(document)));
  assert.equal(run(file).status,0);
  writeFileSync(file,document+' '.repeat(MAX_FILE_BYTES-Buffer.byteLength(document)+1));
  const oversized = run(file);
  writeFileSync(file,'private-json-marker-invalid');
  const malformed = run(file);
  for(const [result,code] of [[oversized,'INPUT_TOO_LARGE'],[malformed,'INPUT_JSON'],
    [run(file+'-missing'),'INPUT_READ'],[run(dir),'INPUT_READ'],[run(),'INPUT_ARGUMENTS']]){
    assert.equal(result.status,2,String(result.error));
    assert.equal(result.stdout,'');
    assert.equal(result.stderr,JSON.stringify({code})+'\n');
  }
});

test('server name component follows the Registry parser boundaries without echoing names', t => {
  const dir = mkdtempSync(join(tmpdir(),'registry-name-boundaries-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'name-fixture.json');
  const namespace = 'com.example/';
  for (const suffix of ['a1','A_b.c-Z9','a'.repeat(200-namespace.length)]) {
    writeFileSync(file,JSON.stringify({...good,name:namespace+suffix}));
    const result = run(file);
    assert.equal(result.status,0,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout),{findings:[]});
  }
  for (const suffix of ['_synthetic','synthetic-','.synthetic','synthetic_','a','a'.repeat(201-namespace.length)]) {
    writeFileSync(file,JSON.stringify({...good,name:namespace+suffix}));
    const result = run(file);
    assert.equal(result.status,1,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout),{findings:[{code:'SERVER_NAME',path:'/name'}]});
    assert.equal(result.stderr,'');
  }
});

test('literal URL syntax and exact non-SemVer releases match the local Registry preflight', t => {
  const dir = mkdtempSync(join(tmpdir(),'registry-url-version-shape-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'registry-shape-fixture.json');
  const check = manifest => {
    writeFileSync(file,JSON.stringify(manifest));
    const result = run(file);
    assert.equal(result.stderr,'');
    return [result.status,JSON.parse(result.stdout).findings];
  };
  for (const version of ['release candidate 1','x-release']) {
    assert.deepEqual(check({...good,version,packages:[{registryType:'npm',identifier:'fixture',version,transport:{type:'stdio'}}]}),[0,[]]);
  }
  for (const url of ['https://example.invalid:abc/mcp','https://example.invalid/%zz']) {
    const manifest = {...good,remotes:[{type:'sse',url}],packages:[{
      registryType:'npm',identifier:'fixture',transport:{type:'streamable-http',url},
    }]};
    assert.deepEqual(check(manifest),[1,[
      {code:'PACKAGE_TRANSPORT_URL',path:'/packages/0/transport/url'},
      {code:'REMOTE_URL',path:'/remotes/0/url'},
    ]]);
  }
  assert.deepEqual(check({...good,remotes:[{type:'streamable-http',url:'https://{tenant}.example.invalid:{port}/{path}'}]}),[0,[]]);
});
