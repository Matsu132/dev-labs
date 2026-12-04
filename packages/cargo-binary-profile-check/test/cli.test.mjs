import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const name='demo-fiction',binary='fiction-program',feat='fiction-feature';
const base={name,version:'1.0.0'};
const doc=(effectiveFeatures)=>({package:base,binary,effectiveFeatures});
const target=(kind=['bin'],requirements)=>({name:binary,kind,crate_types:['bin'],'required-features':requirements,src_path:'/inert/project/src/main.rs'});
const meta=(targets)=>({version:1,packages:[{...base,targets}]});
function run(t,m,p){
  const dir=mkdtempSync(join(tmpdir(),'cargo-profile-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'metadata.json'),b=join(dir,'launch.json');
  for(const [path,data] of [[a,m],[b,p]]) writeFileSync(path,typeof data==='string'?data:JSON.stringify(data));
  const r=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for (const hidden of [dir, name, binary, feat, '/inert/project']) assert.ok(!r.stdout.includes(hidden));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('matches exact selected binary and effective feature set without opening src_path',t=>{
  assert.deepEqual(run(t,meta([target(['example']),target(['bin'],[feat])]),doc([feat])),{status:0,state:'matched',findings:[]});
  assert.deepEqual(run(t,meta([target()]),doc(null)),{status:0,state:'matched',findings:[]});
});
test('separates absent package, absent binary and example crate type',t=>{
  const x={version:1,packages:[{...base,version:'2.0.0',targets:[]}]};
  assert.deepEqual(run(t,x,doc([])),{status:1,state:'package-absent',findings:[{code:'EXPECTED_PACKAGE_NOT_FOUND'}]});
  assert.deepEqual(run(t,meta([]),doc([])),{status:1,state:'binary-absent',findings:[{code:'EXPECTED_BINARY_NOT_FOUND',packageIndex:0}]});
  assert.deepEqual(run(t,meta([target(['example'])]),doc([])),{status:1,state:'target-not-binary',findings:[{code:'EXPECTED_TARGET_NOT_BINARY',packageIndex:0,targetIndexes:[0]}]});
});
test('distinguishes unknown effective features from known missing ones',t=>{
  const m=meta([target(['bin'],[feat,'extra-inert'])]);
  for (const evidence of [undefined,null]) assert.deepEqual(run(t,m,doc(evidence)),{status:1,state:'unconfirmed',findings:[
    {code:'EFFECTIVE_FEATURES_UNCONFIRMED',packageIndex:0,targetIndex:0,requiredCount:2}
  ]});
  assert.deepEqual(run(t,m,doc([feat])),{status:1,state:'features-missing',findings:[
    {code:'REQUIRED_FEATURES_MISSING',packageIndex:0,targetIndex:0,requirementIndexes:[1]}
  ]});
  assert.deepEqual(run(t,m,doc([])),{status:1,state:'features-missing',findings:[
    {code:'REQUIRED_FEATURES_MISSING',packageIndex:0,targetIndex:0,requirementIndexes:[0,1]}
  ]});
});
test('rejects ambiguous exact packages and binary targets without guessing selection',t=>{
  const m=meta([target()]);
  m.packages.push({...m.packages[0],source:'inert-other-location'});
  assert.deepEqual(run(t,m,doc([])),{status:1,state:'unconfirmed',findings:[{code:'EXPECTED_PACKAGE_AMBIGUOUS',packageIndexes:[0,1]}]});
  assert.deepEqual(run(t,meta([target(),target()]),doc([])),{status:1,state:'unconfirmed',findings:[{code:'EXPECTED_BINARY_AMBIGUOUS',packageIndex:0,targetIndexes:[0,1]}]});
});
test('bounded invalid data and duplicate keys are input errors',t=>{
  assert.deepEqual(run(t,meta([target(['bin'],null)]),doc([])),{status:2,code:'INVALID_REQUIRED_FEATURES',targetIndex:0,packageIndex:0});
  assert.deepEqual(run(t,{version:2,packages:[]},doc([])),{status:2,code:'INVALID_METADATA_V1'});
  assert.deepEqual(run(t,meta([target()]),doc([feat,feat])),{status:2,code:'INVALID_LAUNCH_PROFILE'});
  assert.deepEqual(run(t,'{"version":1,"versio\\u006e":1}',doc([])),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'cargo-metadata'});
  assert.deepEqual(run(t,'x'.repeat(1048577),doc([])),{status:2,code:'INVALID_INPUT'});
});
