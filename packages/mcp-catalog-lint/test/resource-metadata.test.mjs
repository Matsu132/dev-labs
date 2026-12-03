import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';
import {lintCatalog} from '../dist/lint.js';

const resource = (i, props = {}) => ({name:'resource'+i,uri:'fixture://resource/'+i,...props});
const template = (i, props = {}) => ({name:'template'+i,uriTemplate:'fixture://template/'+i+'/{id}',...props});

test('optional resource metadata accepts omitted values, safe byte boundaries and common media types', () => {
  const value = {
    resources:[resource(0),resource(1,{size:0,mimeType:'text/plain; charset=UTF-8'}),
      resource(2,{size:Number.MAX_SAFE_INTEGER,mimeType:'application/vnd.example+json'})],
    resourceTemplates:[template(0),template(1,{mimeType:'Application/JSON; profile="synthetic profile"'})],
  };
  assert.deepEqual(lintCatalog(value),[]);
});

test('resource metadata findings redact values and flag only applicable fields', () => {
  const value = {
    resources:[resource(0,{size:-1,mimeType:'synthetic-not-a-media-type'}),
      resource(1,{size:1.5,mimeType:'text/*'}),
      resource(2,{size:Number.MAX_SAFE_INTEGER+1,mimeType:'text/plain\n'}),
      resource(3,{size:'123',mimeType:'text/plain; charset'}),
      resource(4,{size:null,mimeType:null})],
    resourceTemplates:[template(0,{mimeType:'text /plain',size:-1}),
      template(1,{mimeType:'application/json; profile="missing terminator'})],
  };
  const findings = lintCatalog(value);
  assert.deepEqual(findings.map(f=>[f.code,f.path]),[
    ...[0,1,2,3,4].flatMap(i=>[
      ['RESOURCE_MIME_TYPE','$.resources['+i+'].mimeType'],
      ['RESOURCE_SIZE','$.resources['+i+'].size'],
    ]),
    ['RESOURCE_MIME_TYPE','$.resourceTemplates[0].mimeType'],
    ['RESOURCE_MIME_TYPE','$.resourceTemplates[1].mimeType'],
  ]);
  assert.doesNotMatch(JSON.stringify(findings),/fixture:|synthetic-not-a-media-type|missing terminator/);
});

test('compiled CLI includes only coded resource metadata findings for a saved Inspector catalog', () => {
  const cli = fileURLToPath(new URL('../dist/cli.js',import.meta.url));
  const result = spawnSync(process.execPath,[cli,'--input-format','inspector-json','--format','json','-'],{
    input:JSON.stringify({result:{resources:[resource(0,{size:-4})],
      resourceTemplates:[template(0,{mimeType:'synthetic-invalid-media-type'})]}}),
    encoding:'utf8',timeout:5000,
  });
  assert.equal(result.status,1,result.stderr);
  assert.equal(result.stderr,'');
  assert.deepEqual(JSON.parse(result.stdout).findings.map(f=>[f.code,f.path]),[
    ['RESOURCE_SIZE','$.resources[0].size'],
    ['RESOURCE_MIME_TYPE','$.resourceTemplates[0].mimeType'],
  ]);
});
