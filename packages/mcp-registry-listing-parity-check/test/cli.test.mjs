import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const official='io.modelcontextprotocol.registry/official';
const manifest=()=>({name:'invalid.example/sample-server',version:'1.0.0',description:'A fictional saved record.',
  packages:[{registryType:'npm',identifier:'sample-invalid',version:'1.0.0',transport:{type:'stdio'},
    environmentVariables:[{name:'MODE',isRequired:true},{name:'SEED',isRequired:true,default:'inert-base'}]}],
  remotes:[{type:'streamable-http',url:'https://sample.invalid/mcp',headers:[{name:'X-Sample',isRequired:true}]}]});
const envelope=(server,status='active',isLatest=false)=>({server,_meta:{[official]:{status,isLatest}}});
const page=(rows,nextCursor)=>({servers:rows,metadata:{count:rows.length,nextCursor}});
function run(t,m,r) {
  const dir=mkdtempSync(join(tmpdir(),'listing-parity-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'manifest.json'),b=join(dir,'snapshot.json');
  writeFileSync(a,typeof m==='string'?m:JSON.stringify(m));
  writeFileSync(b,typeof r==='string'?r:JSON.stringify(r));
  const result=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(result.stderr,'');
  for (const forbidden of ['invalid.example','sample.invalid','inert-','X-Sample','SEED']) assert.ok(!result.stdout.includes(forbidden));
  return {status:result.status,...JSON.parse(result.stdout)};
}

test('keys by exact name and version even when an adjacent version is latest',t=>{
  const m=manifest(),a=manifest();
  a.packages[0].environmentVariables.reverse();
  a.packages[0].environmentVariables[0].default='inert-changed';
  a.remotes[0]={headers:[{value:'inert-value',name:'x-sample',isRequired:true}],url:'https://sample.invalid/mcp?sample=inert-query',type:'streamable-http'};
  assert.deepEqual(run(t,m,page([envelope({...a,version:'1.0.1'},'active',true),envelope(a)])),{status:0,state:'matched',findings:[]});
});
test('reports description, transport, distribution and required-name drift distinctly',t=>{
  const m=manifest(),a=manifest();
  a.description='A different fictional description';
  a.packages.push({registryType:'pypi',identifier:'another-sample',transport:{type:'stdio'}});
  a.remotes[0].type='sse';
  a.remotes[0].headers[0].name='Different';
  assert.deepEqual(run(t,m,envelope(a)),{status:1,state:'matched',findings:[
    {code:'DESCRIPTION_CHANGED'},{code:'DISTRIBUTION_CHANGED'},{code:'TRANSPORT_CHANGED'},{code:'REQUIRED_INPUTS_CHANGED'}
  ]});
  const onlyTransport=manifest(); onlyTransport.remotes[0].type='sse';
  assert.deepEqual(run(t,m,envelope(onlyTransport)),{status:1,state:'matched',findings:[{code:'TRANSPORT_CHANGED'}]});
});
test('distinguishes absent records from incomplete, malformed and duplicate evidence',t=>{
  const m=manifest(), other=envelope({...m,version:'1.0.1'});
  assert.deepEqual(run(t,m,page([other])),{status:1,state:'absent',findings:[{code:'EXACT_MATCH_ABSENT_FROM_SNAPSHOT'}]});
  assert.deepEqual(run(t,m,page([other],'inert-cursor')),{status:1,state:'unconfirmed',findings:[{code:'EXACT_MATCH_UNCONFIRMED'}]});
  assert.deepEqual(run(t,m,page([null])),{status:1,state:'unconfirmed',findings:[{code:'EXACT_MATCH_UNCONFIRMED'}]});
  assert.deepEqual(run(t,m,page([envelope(m),envelope(m)])),{status:1,state:'unconfirmed',findings:[{code:'DUPLICATE_EXACT_MATCH'}]});
});
test('requires explicit recognized listing status from the response rather than isLatest',t=>{
  const m=manifest();
  assert.deepEqual(run(t,m,envelope(m,'deprecated',true)),{status:1,state:'non-active',findings:[{code:'LISTING_NOT_ACTIVE'}]});
  assert.deepEqual(run(t,m,{server:m}),{status:1,state:'unconfirmed',findings:[{code:'LISTING_STATUS_UNCONFIRMED'}]});
  const a=manifest(); a.remotes[0].url='https://sample.invalid/{location}';
  assert.deepEqual(run(t,m,envelope(a)),{status:1,state:'unconfirmed',findings:[{code:'UNSUPPORTED_SNAPSHOT_PROJECTION'}]});
});
test('rejects invalid input, duplicate JSON keys and oversized snapshots',t=>{
  const m=manifest();
  assert.deepEqual(run(t,m,'{"server":{},"ser\\u0076er":{}}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'snapshot'});
  assert.deepEqual(run(t,{...m,name:''},envelope(m)),{status:2,code:'INVALID_MANIFEST_IDENTITY'});
  assert.deepEqual(run(t,m,'x'.repeat(262145)),{status:2,code:'INVALID_INPUT'});
});

test('compares plain HTTP for package-local transports without accepting HTTP remotes', t => {
  for (const type of ['sse', 'streamable-http']) {
    const m=manifest(), a=manifest();
    m.packages[0].transport={type,url:'http://local-package.invalid/mcp'};
    a.packages[0].transport={type,url:'http://local-package.invalid/mcp?fixture=inert-local'};
    assert.deepEqual(run(t,m,envelope(a)),{status:0,state:'matched',findings:[]});
    a.packages[0].transport.url='http://local-package.invalid/other';
    assert.deepEqual(run(t,m,envelope(a)),{status:1,state:'matched',findings:[{code:'TRANSPORT_CHANGED'}]});
  }
  const remote=manifest();
  remote.remotes[0].url='http://sample.invalid/mcp';
  assert.deepEqual(run(t,remote,envelope(remote)),{status:2,code:'UNSUPPORTED_MANIFEST_PROJECTION'});
});
