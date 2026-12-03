import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {checkMetadata} from '../src/index.ts';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const issuer='https://issuer.example.invalid', resource='https://resource.example.invalid/mcp';
const server={kind:'authorization-server',expected:issuer}, protectedResource={kind:'protected-resource',expected:resource};
const finding=(code,field,severity='error')=>field?{severity,code,field}:{severity,code};

test('identity equality is exact and independent of URL parsing or normalization',()=>{
  assert.deepEqual(checkMetadata({issuer},server),[]);
  assert.deepEqual(checkMetadata({issuer:issuer+'/'},server),[finding('ISSUER_MISMATCH','issuer')]);
  assert.deepEqual(checkMetadata({resource:resource+'/'},protectedResource),[finding('RESOURCE_MISMATCH','resource')]);
  assert.deepEqual(checkMetadata({},server),[finding('MISSING_IDENTITY','issuer')]);
  assert.deepEqual(checkMetadata([],server),[finding('INVALID_DOCUMENT')]);
  assert.deepEqual(checkMetadata({issuer},{...server,expected:issuer+'?invalid'}),[finding('INVALID_EXPECTATION')]);
});

test('check specified URL fields and use the opt-in JWKS policy only for AS metadata',()=>{
  const invalid={issuer,authorization_endpoint:'http://issuer.example.invalid/authorize',token_endpoint:'/relative',
    registration_endpoint:'https://issuer.example.invalid/register',jwks_uri:null};
  assert.deepEqual(checkMetadata(invalid,server),[
    finding('NON_HTTPS_URL','authorization_endpoint'),finding('INVALID_URL','token_endpoint'),
    finding('INVALID_URL','jwks_uri'),finding('DEPRECATED_DCR','registration_endpoint','warning'),
  ]);
  assert.deepEqual(checkMetadata({issuer},server),[]);
  assert.deepEqual(checkMetadata({issuer},{...server,requireJwks:true}),[finding('MISSING_JWKS_URI','jwks_uri')]);
  assert.deepEqual(checkMetadata({resource},{...protectedResource,requireJwks:true}),[finding('INVALID_EXPECTATION')]);
  assert.deepEqual(checkMetadata({resource,authorization_servers:[]},protectedResource),[finding('INVALID_ISSUER_LIST','authorization_servers')]);
  assert.deepEqual(checkMetadata({resource,authorization_servers:[issuer,'http://unsafe.example.invalid',42],
    jwks_uri:'http://resource.example.invalid/keys'},protectedResource),[
    finding('NON_HTTPS_URL','jwks_uri'),finding('INVALID_URL','authorization_servers'),finding('NON_HTTPS_URL','authorization_servers'),
  ]);
});

test('CLI reports only redacted codes, and handles warning, error and invalid-input exits',t=>{
  const dir=mkdtempSync(join(tmpdir(),'saved-oauth-metadata-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'private-path.json');
  const run=(...args)=>spawnSync(process.execPath,[cli,...args,file],{encoding:'utf8',timeout:5000});
  writeFileSync(file,JSON.stringify({issuer,registration_endpoint:'https://private-registration.example.invalid'}));
  const warning=run('authorization-server',issuer);
  assert.equal(warning.status,0,warning.stderr);
  assert.deepEqual(JSON.parse(warning.stdout),{findings:[finding('DEPRECATED_DCR','registration_endpoint','warning')]});
  const strict=run('--require-jwks','authorization-server',issuer);
  assert.equal(strict.status,1,strict.stderr);
  assert.match(strict.stdout,/MISSING_JWKS_URI/);
  assert.doesNotMatch(strict.stdout+strict.stderr,/example\.invalid|private-/);
  writeFileSync(file,'{"issuer":"private-secret"');
  const broken=run('authorization-server',issuer);
  assert.equal(broken.status,2,broken.stderr);
  assert.deepEqual(JSON.parse(broken.stdout),{findings:[finding('INVALID_INPUT')]});
  writeFileSync(file,' '.repeat(256*1024+1));
  const oversized=run('authorization-server',issuer);
  assert.equal(oversized.status,2,oversized.stderr);
  assert.deepEqual(JSON.parse(oversized.stdout),{findings:[finding('INVALID_INPUT')]});
});

test('bundled synthetic examples cover valid metadata and the invalid review profile',()=>{
  const examples=fileURLToPath(new URL('../examples/',import.meta.url));
  for(const [mode,id,file] of [
    ['authorization-server',issuer,'authorization-server.json'],['protected-resource',resource,'protected-resource.json'],
  ]){
    const result=spawnSync(process.execPath,[cli,mode,id,join(examples,file)],{encoding:'utf8',timeout:5000});
    assert.equal(result.status,0,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout),{findings:[]});
  }
  const negative=spawnSync(process.execPath,[cli,'--require-jwks','authorization-server',issuer,join(examples,'invalid-authorization-server.json')],{encoding:'utf8',timeout:5000});
  assert.equal(negative.status,1,negative.stderr);
  assert.deepEqual(JSON.parse(negative.stdout),{findings:[
    finding('ISSUER_MISMATCH','issuer'),finding('NON_HTTPS_URL','token_endpoint'),
    finding('MISSING_JWKS_URI','jwks_uri'),finding('DEPRECATED_DCR','registration_endpoint','warning'),
  ]});
});
