import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const img='application/vnd.oci.image.manifest.v1+json';
const idx='application/vnd.oci.image.index.v1+json';
const key=k=>'org.opencontainers.image.'+k;
const expected={version:'1.0.0',source:'https://source.invalid/example',revision:'inert-revision'};
const amd={os:'linux',architecture:'amd64'};
const arm={os:'linux',architecture:'arm64',variant:'v8'};
const annotations=(value=expected)=>Object.fromEntries(Object.entries(value).map(([k,v])=>[key(k),v]));
const desc=(platform,a=annotations(),more={})=>({mediaType:img,platform,annotations:a,...more});
const index=(manifests,a)=>({schemaVersion:2,mediaType:idx,manifests,annotations:a});
const manifest=(a)=>({schemaVersion:2,mediaType:img,config:{mediaType:'application/vnd.oci.image.config.v1+json'},layers:[],annotations:a});
const plan=(scope,platforms)=>({scope,expected,platforms});
function run(t,m,e) {
  const dir=mkdtempSync(join(tmpdir(),'oci-annotations-cli-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'artifact.json'),b=join(dir,'expected.json');
  writeFileSync(a,typeof m==='string'?m:JSON.stringify(m));
  writeFileSync(b,JSON.stringify(e));
  const r=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  assert.ok(!r.stdout.includes('source.invalid')&&!r.stdout.includes('inert-revision')&&!r.stdout.includes(dir));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('matches root manifest, index and exact platform descriptor release metadata',t=>{
  for (const [a,e] of [[manifest(annotations()),plan('manifest')],[index([],annotations()),plan('index')],
    [index([desc(arm),desc(amd)]),plan('platform-descriptors',[amd,arm])]]) {
    assert.deepEqual(run(t,a,e),{status:0,findings:[]});
  }
});
test('reports distinct missing, mismatched and wrong-scope root evidence',t=>{
  const a=index([desc(amd,annotations({version:expected.version}))],annotations({revision:'other-revision'}));
  assert.deepEqual(run(t,a,plan('index')),{status:1,findings:[
    {code:'ANNOTATION_AT_OTHER_SCOPE',field:'version'},
    {code:'ANNOTATION_MISSING',field:'source'},
    {code:'ANNOTATION_VALUE_MISMATCH',field:'revision'}
  ]});
  assert.deepEqual(run(t,a,plan('manifest')),{status:1,findings:[{code:'WRONG_ARTIFACT_SCOPE'}]});
});
test('locates platform mismatch, root-only value and divergent annotations',t=>{
  const a=index([desc(amd),desc(arm,annotations({source:expected.source,revision:'other'}))],annotations());
  assert.deepEqual(run(t,a,plan('platform-descriptors',[amd,arm])),{status:1,findings:[
    {code:'ANNOTATION_AT_OTHER_SCOPE',field:'version',platformIndex:1,descriptorIndex:1},
    {code:'PLATFORM_ANNOTATION_MISMATCH',field:'revision',platformIndex:1,descriptorIndex:1},
    {code:'PLATFORM_ANNOTATIONS_DIVERGE',field:'revision',platformIndexes:[0,1]}
  ]});
});
test('does not conflate duplicates, different variants or unattached descriptor kinds',t=>{
  const a=index([desc(amd),desc(amd),desc({...arm,variant:'v7'}),desc(arm,annotations(),{mediaType:idx}),
    desc(arm,annotations(),{artifactType:'application/x-test'})],annotations());
  assert.deepEqual(run(t,a,plan('platform-descriptors',[amd,arm])),{status:1,findings:[
    {code:'PLATFORM_DESCRIPTOR_AMBIGUOUS',platformIndex:0},{code:'PLATFORM_DESCRIPTOR_NOT_FOUND',platformIndex:1}
  ]});
});
test('rejects malformed data, excessive input and duplicate JSON fields',t=>{
  assert.deepEqual(run(t,manifest(annotations()),plan('platform-descriptors',[arm,arm])),{status:2,code:'INVALID_EXPECTATIONS'});
  assert.deepEqual(run(t,index([],annotations({version:null})),plan('index')),{status:2,code:'INVALID_OCI_ARTIFACT'});
  assert.deepEqual(run(t,'{"schemaVersion":2,"schemaVersio\\u006e":2}',plan('index')),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'artifact'});
  assert.deepEqual(run(t,'x'.repeat(262145),plan('index')),{status:2,code:'INVALID_INPUT'});
});
