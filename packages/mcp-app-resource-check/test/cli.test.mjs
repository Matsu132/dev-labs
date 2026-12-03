import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {checkAppsFixture, MAX_FILE_BYTES} from '../check.mjs';

const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const example = name => fileURLToPath(new URL('../examples/'+name+'.json',import.meta.url));
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const app = {uri:'ui://fixture/view',mimeType:'text/html;profile=mcp-app'};

test('actual CLI accepts ordinary and scoped wildcard declarations and matches listing to saved read', () => {
  const result = run(example('valid'));
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{findings:[]});
  assert.equal(result.stderr,'');
  assert.deepEqual(checkAppsFixture({contents:[app],tools:[{_meta:{'ui/resourceUri':app.uri}}]}),[]);
});

test('actual CLI reports redacted link, MIME, duplicate, and unrestricted sources findings', () => {
  const result = run(example('invalid'));
  assert.equal(result.status,1,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).findings,[
    {code:'UI_RESOURCE_URI_COLLISION',path:'/resources/1/uri'},
    {code:'UI_RESOURCE_MIME',path:'/resources/1/mimeType'},
    {code:'UI_RESOURCE_MIME',path:'/contents/0/mimeType'},
    {code:'UI_UNRESTRICTED_RESOURCE_SOURCE',path:'/contents/0/_meta/ui/csp/resourceDomains/0'},
    {code:'UI_UNRESTRICTED_RESOURCE_SOURCE',path:'/contents/0/_meta/ui/csp/resourceDomains/1'},
    {code:'UI_RESOURCE_SOURCE_ORIGIN',path:'/contents/0/_meta/ui/csp/resourceDomains/2'},
    {code:'TOOL_UI_RESOURCE_UNDECLARED',path:'/tools/0/_meta/ui/resourceUri'},
  ]);
  assert.doesNotMatch(result.stdout,/PRIVATE-SYNTHETIC-BODY|synthetic\/view|non-origin-marker/);
});

test('ignores ordinary data and body values and recognizes only the declared metadata shape', () => {
  assert.deepEqual(checkAppsFixture({
    resources:[
      {uri:'fixture://data',mimeType:'text/plain',text:'UNINSPECTED-MARKER'},
      {...app,_meta:{ui:{csp:{connectDomains:['wss://service.example.invalid']}}}},
    ],
    contents:[{...app,blob:'UNINSPECTED-NON-BINARY-MARKER'}],
  }),[]);
  assert.deepEqual(checkAppsFixture({resources:[
    {...app,_meta:{ui:{csp:'unsupported-raw-string'}}},
    {...app,uri:'ui://fixture/other',_meta:{ui:{csp:{resourceDomains:null}}}},
  ]}),[
    {code:'UI_CSP_OBJECT',path:'/resources/0/_meta/ui/csp'},
    {code:'UI_RESOURCE_DOMAINS_ARRAY',path:'/resources/1/_meta/ui/csp/resourceDomains'},
  ]);
});

test('actual CLI bounds input bytes and never prints input names or malformed text', t => {
  const dir = mkdtempSync(join(tmpdir(),'mcp-app-resource-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const p = join(dir,'PRIVATE-NAME-MARKER.json');
  const fixture = JSON.stringify({resources:[]});
  writeFileSync(p,fixture+' '.repeat(MAX_FILE_BYTES-Buffer.byteLength(fixture)));
  assert.equal(run(p).status,0);
  writeFileSync(p,fixture+' '.repeat(MAX_FILE_BYTES+1-Buffer.byteLength(fixture)));
  const oversized = run(p);
  writeFileSync(p,'PRIVATE-BROKEN-JSON-MARKER');
  for (const [result,code] of [[oversized,'INPUT_TOO_LARGE'],[run(p),'INPUT_JSON'],[run(p+'.missing'),'INPUT_READ'],[run(),'INPUT_ARGUMENTS']]) {
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.equal(result.stderr,JSON.stringify({code})+'\n');
  }
});
