import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const path=(name)=>fileURLToPath(new URL('../examples/'+name+'.json',import.meta.url));
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const load=name=>JSON.parse(readFileSync(path(name),'utf8'));
const run=file=>spawnSync(process.execPath,[cli,file],{encoding:'utf8',timeout:5000});
function local(t,contents){
  const dir=mkdtempSync(join(tmpdir(),'discover-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'PRIVATE-FIXTURE');
  writeFileSync(file,contents);
  return run(file);
}
function report(result,status){
  assert.equal(result.status,status,result.stderr);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/PRIVATE/);
  return JSON.parse(result.stdout).findings;
}
const codes=(r,s)=>report(r,s).map(f=>f.code);
test('direct, discovery and combined CLI fixtures pass without identity',t=>{
  assert.deepEqual(report(run(path('direct')),0),[]);
  assert.deepEqual(report(run(path('discovery')),0),[]);
  assert.deepEqual(report(local(t,JSON.stringify({...load('direct'),...load('discovery')})),0),[]);
});
test('correlates IDs by exact type and verifies cache and known capability flags',()=>{
  assert.deepEqual(codes(run(path('malformed')),1),['RESPONSE_ID_MISMATCH','CAPABILITY_FLAG','CACHE_TTL']);
});
test('both requests require independent version and capability metadata',t=>{
  const d={...load('direct'),...load('discovery')};
  delete d.request.params._meta['io.modelcontextprotocol/clientCapabilities'];
  d.discovery.request.params._meta['io.modelcontextprotocol/protocolVersion']='PRIVATE-REVISION';
  d.discovery.request.params.extra='PRIVATE-EXTRA';
  assert.deepEqual(codes(local(t,JSON.stringify(d)),1),['DISCOVERY_BODY_PARAMS','PROTOCOL_VERSION','CAPABILITIES_OBJECT']);
});
test('rejects incomplete discovery and checks present identity without inspecting values',t=>{
  const d=load('discovery');
  const result=d.discovery.response.result;
  result.resultType='input_required';
  result.supportedVersions=['2025-11-25','PRIVATE-VERSION'];
  result.capabilities=[];
  result.cacheScope=5;
  result._meta={'io.modelcontextprotocol/serverInfo':{name:'PRIVATE-NAME'}};
  assert.deepEqual(codes(local(t,JSON.stringify(d)),1),['RESULT_TYPE','SUPPORTED_VERSIONS','CAPABILITIES_OBJECT','CACHE_SCOPE','IDENTITY_SHAPE']);
});
test('rejects invalid envelopes, malformed input, and oversized files',t=>{
  const d=load('discovery');
  d.discovery.request.id=1.5;
  d.discovery.response.error={message:'PRIVATE-ERROR'};
  assert.deepEqual(codes(local(t,JSON.stringify(d)),1),['REQUEST_ENVELOPE','RESPONSE_ENVELOPE']);
  const malformed=local(t,'PRIVATE-BAD');
  assert.equal(malformed.status,2);
  assert.equal(malformed.stderr,'{"code":"INPUT_JSON"}\n');
  const large=local(t,' '.repeat(262145));
  assert.equal(large.status,2);
  assert.equal(large.stderr,'{"code":"INPUT_LIMIT"}\n');
});
