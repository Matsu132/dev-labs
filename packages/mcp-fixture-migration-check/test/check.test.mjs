import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
function run(...args){
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
 assert.ifError(result.error);
 assert.equal(result.signal,null);
 assert.equal(result.stderr,'');
 return {exit:result.status,...JSON.parse(result.stdout)};
}
function paths(version){
 return ['catalog','trace','auth'].flatMap(kind=>
  ['--'+kind,fileURLToPath(new URL('../examples/'+version+'/'+kind+'.json',import.meta.url))]);
}
function supplied(kind,data,raw=false){
 const dir=mkdtempSync(join(tmpdir(),'mcp-migration-'));
 try{
  const path=join(dir,'synthetic-input.json');
  writeFileSync(path,raw?data:JSON.stringify(data));
  return run('--'+kind,path);
 }finally{rmSync(dir,{force:true,recursive:true});}
}
const finding=(fixture,code)=>({fixture,code});

test('the before example covers all named migration findings with codes and fixture indexes only',()=>{
 assert.deepEqual(run(...paths('before')),{exit:1,findings:[
  finding(0,'DEPRECATED_HTTP_SSE'),finding(0,'DEPRECATED_LOGGING'),
  finding(0,'DEPRECATED_ROOTS'),finding(0,'DEPRECATED_SAMPLING'),
  finding(1,'REMOVED_INITIALIZE_HANDSHAKE'),finding(1,'REMOVED_SESSION_HEADER'),
  finding(2,'DEPRECATED_DYNAMIC_CLIENT_REGISTRATION'),
 ]});
});

test('after examples have no findings and fixture indexes follow argument order',()=>{
 assert.deepEqual(run(...paths('after')),{exit:0,findings:[]});
 assert.deepEqual(run(paths('after')[0],paths('after')[1],paths('before')[4],paths('before')[5]),{exit:1,findings:[
  finding(1,'DEPRECATED_DYNAMIC_CLIENT_REGISTRATION'),
 ]});
});

test('matches exact methods, case-insensitive header names and deduplicates findings',()=>{
 const data={messages:[
  {method:'logging/setLevel',headers:{'MCP-SESSION-ID':'synthetic-private-value'}},
  {method:'notifications/message',headers:{'mcp-session-id':'another-value'}},
  {method:'tools/call',params:{method:'initialize',headers:{'Mcp-Session-Id':'ignored'}}},
 ]};
 assert.deepEqual(supplied('trace',data),{exit:1,findings:[
  finding(0,'DEPRECATED_LOGGING'),finding(0,'REMOVED_SESSION_HEADER'),
 ]});
});

test('ignores nested lookalikes and reports DCR advertisement even alongside metadata documents',()=>{
 assert.deepEqual(supplied('catalog',{transport:'stdio',capabilities:{tools:{}},tools:[
  {name:'initialize',description:'sampling and roots',transport:'sse'},
 ]}),{exit:0,findings:[]});
 assert.deepEqual(supplied('auth',{issuer:'https://issuer.invalid',client_id_metadata_document_supported:true,
  registration_endpoint:'https://issuer.invalid/private'}),{exit:1,findings:[
  finding(0,'DEPRECATED_DYNAMIC_CLIENT_REGISTRATION'),
 ]});
});

test('rejects missing, oversize, malformed and mismatched fixture shapes without path or data output',()=>{
 assert.deepEqual(run(),{exit:2,findings:[finding(null,'INVALID_ARGUMENTS')]});
 assert.deepEqual(run('--unknown','example.json'),{exit:2,findings:[finding(null,'INVALID_ARGUMENTS')]});
 for(const result of [run('--trace','missing-synthetic.json'),supplied('trace','{',true),
  supplied('trace',' '.repeat(256*1024+1),true),supplied('trace',{messages:[{headers:[]}]})]){
  assert.deepEqual(result,{exit:2,findings:[finding(0,'INVALID_TRACE_FIXTURE')]});
 }
 assert.deepEqual(supplied('catalog',{messages:[]}),{exit:2,findings:[finding(0,'INVALID_CATALOG_FIXTURE')]});
 assert.deepEqual(supplied('auth',{registration_endpoint:false}),{exit:2,findings:[finding(0,'INVALID_AUTH_FIXTURE')]});
});

test('bounds trace rows and header names',()=>{
 const invalid={exit:2,findings:[finding(0,'INVALID_TRACE_FIXTURE')]};
 assert.deepEqual(supplied('trace',{messages:Array.from({length:1001},()=>({method:'tools/list'}))}),invalid);
 const headers=Object.fromEntries(Array.from({length:65},(_,i)=>['synthetic-'+i,'unused']));
 assert.deepEqual(supplied('trace',{messages:[{headers}]}),invalid);
});
