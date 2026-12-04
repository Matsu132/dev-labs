import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const example=fileURLToPath(new URL('../examples/valid.json',import.meta.url));
const unsupported=fileURLToPath(new URL('../examples/unsupported.json',import.meta.url));
const fixture=()=>JSON.parse(readFileSync(example,'utf8'));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
function runFixture(t,fixture) {
  const dir=mkdtempSync(join(tmpdir(),'hs-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'PrivatePath');
  writeFileSync(path,JSON.stringify(fixture));
  return run(path);
}
function findings(result,status){
  assert.equal(result.status,status,result.stderr);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/Private/);
  return JSON.parse(result.stdout).findings;
}
const code=(result,status)=>findings(result,status).map(f=>f.code);
const c='client-to-server',s='server-to-client';
const msg=(direction,method,requestId)=>({direction,message:{jsonrpc:'2.0',method,...(requestId===undefined?{}:{id:requestId})}});

test('valid fixture and known version counteroffer without a supported set both pass',t=>{
  assert.deepEqual(findings(run(example),0),[]);
  const v=fixture();
  v.initializeResponse.result.protocolVersion='2025-06-18';
  assert.deepEqual(findings(runFixture(t,v),0),[]);
  delete v.followUp;
  assert.deepEqual(findings(runFixture(t,v),0),[]);
  assert.deepEqual(code(run(unsupported),1),['NEGOTIATED_VERSION_UNSUPPORTED']);
});

test('unsupported lifecycle differs from unknown legacy response revision',t=>{
  assert.deepEqual(findings(runFixture(t,{mode:'stateless'}),1),[{code:'LIFECYCLE_UNSUPPORTED',path:'/mode'}]);
  const v=fixture();
  v.initializeResponse.result.protocolVersion='2026-07-28';
  assert.deepEqual(code(runFixture(t,v),1),['LIFECYCLE_UNSUPPORTED']);
  v.initializeResponse.result.protocolVersion='PrivateVersion';
  assert.deepEqual(code(runFixture(t,v),1),['NEGOTIATED_VERSION_UNKNOWN']);
});

test('checks the envelope and redacts missing version, capabilities and implementation fields',t=>{
  const v=fixture();
  delete v.followUp;
  delete v.initializeRequest.params.protocolVersion;
  delete v.initializeRequest.params.clientInfo;
  delete v.initializeResponse.result.serverInfo;
  delete v.initializeResponse.result.capabilities;
  v.initializeResponse.id='PrivateID';
  assert.deepEqual(code(runFixture(t,v),1),['INITIALIZE_RESPONSE','OFFERED_VERSION_MISSING','IMPLEMENTATION_NAME','IMPLEMENTATION_VERSION','IMPLEMENTATION_NAME','IMPLEMENTATION_VERSION','CAPABILITIES_OBJECT']);
});

test('validates completion order, ping exception and notification direction',t=>{
  const v=fixture();
  v.followUp=[msg(c,'ping',5),msg(s,'ping',6),msg(s,'notifications/message'),msg(c,'tools/list',7),msg(s,'notifications/initialized')];
  assert.deepEqual(code(runFixture(t,v),1),['REQUEST_BEFORE_INITIALIZED','INITIALIZED_NOTIFICATION_INVALID','INITIALIZED_NOTIFICATION_MISSING']);
});

test('checks the owning side and capability flags rather than unrelated declarations',t=>{
  const v=fixture();
  v.initializeRequest.params.capabilities={tools:{},resources:{subscribe:true},prompts:{},logging:{}};
  v.initializeResponse.result.capabilities={resources:{},sampling:{},elicitation:{}};
  v.followUp=[msg(c,'notifications/initialized'),msg(c,'tools/list',2),msg(c,'resources/subscribe',3),
    msg(c,'prompts/get',4),msg(c,'logging/setLevel',5),msg(s,'sampling/createMessage',6),
    msg(s,'elicitation/create',7),msg(c,'sampling/createMessage',8),msg(c,'PrivateExtension',9)];
  assert.deepEqual(code(runFixture(t,v),1),Array(6).fill('FEATURE_NOT_DECLARED').concat('FEATURE_DIRECTION'));
});

test('does not accept an elicitation method in a revision before its introduction',t=>{
  const v=fixture();
  v.initializeResponse.result.protocolVersion='2025-03-26';
  v.followUp=[msg(c,'notifications/initialized'),msg(s,'elicitation/create',2)];
  assert.deepEqual(code(runFixture(t,v),1),['FEATURE_UNAVAILABLE_IN_VERSION']);
});

test('checks offered and negotiated versions independently against a recorded complete client set',t=>{
  const v=fixture();
  v.clientSupportedVersions=['2025-06-18'];
  v.initializeResponse.result.protocolVersion='2025-06-18';
  assert.deepEqual(findings(runFixture(t,v),1),[
    {code:'OFFERED_VERSION_UNSUPPORTED',path:'/initializeRequest/params/protocolVersion'},
  ]);
  v.clientSupportedVersions.push('2025-11-25');
  assert.deepEqual(findings(runFixture(t,v),0),[]);
  delete v.initializeRequest.params.protocolVersion;
  assert.deepEqual(code(runFixture(t,v),1),['OFFERED_VERSION_MISSING']);
  v.initializeRequest.params.protocolVersion='2025-03-26';
  v.clientSupportedVersions=['2024-11-05'];
  assert.deepEqual(code(runFixture(t,v),1),['OFFERED_VERSION_UNSUPPORTED','NEGOTIATED_VERSION_UNSUPPORTED']);
});
