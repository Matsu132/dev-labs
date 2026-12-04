import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const file=path=>fileURLToPath(new URL('../'+path,import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[file('src/cli.mjs'),...args],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout).findings;
const codes=r=>data(r).map(row=>row.code);
const portless=type=>({packages:[{registryType:'oci',transport:{type}}]});
const withArgv=type=>({...portless(type),_meta:{'io.github.matsu132/container-runtime':{packageArgv:{0:['/synthetic','serve']}}}});
async function fixture(t,manifest,docker,compose,extra=[]){
  const dir=await mkdtemp(join(tmpdir(),'runtime-fixture-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'private-server.json');
  await writeFile(path,Buffer.isBuffer(manifest)?manifest:JSON.stringify(manifest));
  const args=[path];
  if(docker!==undefined){
    const f=join(dir,'private-Dockerfile');
    await writeFile(f,docker);
    args.push('--dockerfile',f);
  }
  if(compose!==undefined){
    const f=join(dir,'private-compose.json');
    await writeFile(f,JSON.stringify(compose));
    args.push('--compose',f);
  }
  return run(...args,...extra);
}

test('matching recipe passes through CLI',()=>{
  const r=run(file('examples/server.json'),'--dockerfile',file('examples/Dockerfile'));
  assert.equal(r.status,0,r.stderr);
  assert.deepEqual(data(r),[]);
});

test('drift findings distinguish EXPOSE metadata and host publication, never values',()=>{
  const r=run(file('examples/server.json'),'--dockerfile',file('examples/Dockerfile.drift'),'--compose',file('examples/compose.drift.json'));
  assert.equal(r.status,1,r.stderr);
  assert.deepEqual(codes(r),[
    'MUTABLE_BASE_LATEST','LITERAL_CREDENTIAL_ENV','LITERAL_CREDENTIAL_ENV','NON_ROOT_USER_NOT_DECLARED',
    'STDIO_CONTAINER_EXPOSE','STDIO_CONTAINER_EXPOSE','STDIO_HOST_PORT_PUBLISHED','RUNTIME_COMMAND_MISMATCH',
  ]);
  assert.equal(data(r)[1].line,2);
  assert.equal(data(r)[1].name,'API_KEY');
  assert.doesNotMatch(r.stdout,/never-print|private|\/different|ignored-value|example\.invalid/u);
  assert.equal(r.stderr,'');
});

test('HTTP with in-container declaration needs no host port; absent declaration is distinct',async t=>{
  const good=await fixture(t,portless('streamable-http'),'FROM scratch\nUSER 123\nEXPOSE 8080/tcp\n');
  assert.equal(good.status,0);
  const noPort=await fixture(t,portless('streamable-http'),'FROM scratch\nUSER 123\n');
  assert.equal(noPort.status,1);
  assert.deepEqual(codes(noPort),['HTTP_PORT_NOT_DECLARED']);
});

test('manifest arguments do not invent image command, but explicit opaque command is unverifiable',async t=>{
  const opaque='FROM registry.example.invalid/base:26\nUSER 123\nENTRYPOINT synthetic\n';
  const absent=portless('stdio');
  absent.packages[0].runtimeHint='docker';
  absent.packages[0].packageArguments=[{type:'positional',value:'synthetic'}];
  assert.deepEqual(codes(await fixture(t,absent,opaque)),[]);
  assert.deepEqual(codes(await fixture(t,withArgv('stdio'),opaque)),['RUNTIME_COMMAND_UNVERIFIABLE']);
});

test('internal stage inherits user and Compose explicit entrypoint suppresses image default command',async t=>{
  const docker='FROM scratch AS foundation\nUSER 103\nENTRYPOINT ["/not-matching"]\nCMD ["image-default"]\nFROM foundation\n';
  const compose={services:{server:{entrypoint:['/synthetic'],command:['serve'],environment:{API_KEY:'${SUPPLIED_LATER}'}}}};
  assert.deepEqual(codes(await fixture(t,withArgv('stdio'),docker,compose)),[]);
  const onlyEntry={services:{first:{},server:{entrypoint:['/synthetic','serve']}}};
  assert.deepEqual(codes(await fixture(t,withArgv('stdio'),docker,onlyEntry,['--service','server'])),[]);
});

test('last stage does not reuse previous stage USER and digest pin is not latest',async t=>{
  const r=await fixture(t,portless('stdio'),'FROM scratch AS builder\nUSER 103\nFROM base:latest@sha256:abc\n');
  assert.deepEqual(codes(r),['NON_ROOT_USER_NOT_DECLARED']);
  const q=await fixture(t,portless('stdio'),'FROM registry.example.invalid:5000/base\nUSER 103\n');
  assert.deepEqual(codes(q),['MUTABLE_BASE_LATEST']);
});

test('bounds, selection errors, unsupported forms redact input entirely',async t=>{
  const r=await fixture(t,Buffer.alloc(256*1024+1,32),'FROM scratch\n');
  assert.equal(r.status,2);
  assert.deepEqual(data(r),[{file:null,line:null,code:'INVALID_FIXTURE'}]);
  assert.deepEqual(codes(await fixture(t,portless('stdio'),'FROM scratch\nENV SOME_TOKEN="confidential"unknown\n')),['INVALID_FIXTURE']);
});

test('Compose short port declarations range-check each numeric component',async t=>{
  const manifest=portless('streamable-http');
  for(const config of [
    {ports:['8080:99999']},{ports:['65536:8080']},{ports:['0:8080']},{ports:['8080:00000']},
    {ports:['99999/udp']},{expose:['65536/tcp']},{expose:['0']},{expose:['80:443']},
  ]){
    const r=await fixture(t,manifest,undefined,{services:{app:{user:'10001',...config}}});
    assert.equal(r.status,2);
    assert.deepEqual(data(r),[{file:null,line:null,code:'INVALID_FIXTURE'}]);
  }
  for(const config of [{ports:['1:65535/udp']},{ports:['443/tcp']},{expose:['65535/udp']}]){
    const r=await fixture(t,manifest,undefined,{services:{app:{user:'10001',...config}}});
    assert.equal(r.status,0);
    assert.deepEqual(data(r),[]);
  }
});
