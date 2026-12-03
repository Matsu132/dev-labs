import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
const line=(stream,message)=>({stream,line:JSON.stringify({jsonrpc:'2.0',...message})});
const request=(stream,id)=>line(stream,{id,method:'ping'});
const response=(stream,id)=>line(stream,{id,result:{}});
const check=(t,fixture)=>{
  const dir=mkdtempSync(join(tmpdir(),'stdio-transcript-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'opaque-private-file.json');
  writeFileSync(path,typeof fixture==='string'?fixture:JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/opaque-private/);
  return {status:result.status,...JSON.parse(result.stdout)};
};

test('clean two-way trace permits stderr logs, notification interleaving and ID reuse after response',t=>{
  const id='opaque-private-id';
  const fixture=[request('stdin',id),request('stdout',id),{stream:'stderr',line:'opaque-private-log'},
    line('stdout',{method:'notifications/progress',params:{text:'embedded\nescaped'}}),
    response('stdout',id),response('stdin',id),request('stdin',id),response('stdout',id)];
  assert.deepEqual(check(t,fixture),{status:0,findings:[]});
});
test('one polluted stdout line pinpoints the original row without logging its contents',t=>{
  assert.deepEqual(check(t,[request('stdin',1),{stream:'stderr',line:'opaque-private-log'},
    {stream:'stdout',line:'opaque-private-stray-log'},response('stdout',1)]),
    {status:1,findings:[{code:'INVALID_JSON',row:2}]});
});
test('valid JSON with bad protocol shape and literal multilines are distinct defects',t=>{
  assert.deepEqual(check(t,[
    {stream:'stdout',line:'[]'},
    line('stdout',{id:null,result:{}}),
    line('stdout',{id:1,result:{},error:{code:1,message:'opaque-private-error'}}),
    {stream:'stdout',line:'{\n}'},
  ]),{status:1,findings:[
    {code:'INVALID_MESSAGE',row:0},{code:'INVALID_MESSAGE',row:1},
    {code:'INVALID_MESSAGE',row:2},{code:'MULTILINE_FRAME',row:3},
  ]});
});
test('response matching requires an earlier opposite-direction request and exact ID type',t=>{
  assert.deepEqual(check(t,[response('stdout','opaque-private-id'),request('stdin',1),
    response('stdin',1),response('stdout','1'),response('stdout',1),response('stdout',1)]),
    {status:1,findings:[0,2,3,5].map(row=>({code:'UNMATCHED_RESPONSE',row}))});
});
test('reusing an outstanding ID on the same stream is reported once',t=>{
  assert.deepEqual(check(t,[request('stdin',1),request('stdin',1),response('stdout',1)]),
    {status:1,findings:[{code:'OUTSTANDING_ID_REUSED',row:1}]});
});
test('invalid and oversized fixtures fail without echoing their data',t=>{
  for(const fixture of ['{',' '.repeat(1024*1024+1),Array(2001).fill(line('stdin',{method:'ping'}))]){
    assert.deepEqual(check(t,fixture),{status:2,findings:[{code:'INVALID_FIXTURE',row:null}]});
  }
  assert.deepEqual(check(t,[{stream:'opaque-private-unknown',line:'opaque-private'}]),
    {status:2,findings:[{code:'INVALID_FIXTURE',row:0}]});
  assert.deepEqual(check(t,[{stream:'stderr',line:' '.repeat(65537)}]),
    {status:2,findings:[{code:'INVALID_FIXTURE',row:0}]});
});

const numericRequest=(id)=>({stream:'stdin',line:'{"jsonrpc":"2.0","id":'+id+',"method":"ping"}'});
const numericResponse=(id)=>({stream:'stdout',line:'{"jsonrpc":"2.0","id":'+id+',"result":{}}'});

test('rejects unsafe and fractionally encoded IDs before correlation',t=>{
  assert.deepEqual(check(t,[
    numericRequest('9007199254740992'),numericResponse('9007199254740993'),
    numericRequest('1.25'),numericResponse('1.0000000000000001'),
    numericRequest('1e-400'),
  ]),{status:1,findings:[0,1,2,3,4].map(row=>({code:'INVALID_MESSAGE',row}))});
});

test('accepts exact safe integers expressed in decimal or exponent form',t=>{
  assert.deepEqual(check(t,[
    numericRequest('1.0e3'),numericResponse('1000'),
    numericRequest('9007199254740991'),numericResponse('9007199254740991.0'),
    numericRequest('-0.0'),numericResponse('0'),
  ]),{status:0,findings:[]});
});

test('permits missing or null IDs only for errors where the request ID could not be read',t=>{
  const parseError={code:-32700,message:'opaque-private-parse-error'};
  const invalidRequest={code:-32600,message:'opaque-private-invalid-request'};
  const ordinaryError={code:-32602,message:'opaque-private-invalid-params'};
  assert.deepEqual(check(t,[
    request('stdin',1),line('stdout',{error:parseError}),line('stdout',{id:null,error:invalidRequest}),
    line('stdout',{id:1,error:ordinaryError}),
  ]),{status:0,findings:[]});
  assert.deepEqual(check(t,[
    line('stdout',{error:ordinaryError}),line('stdout',{id:null,error:ordinaryError}),
    line('stdin',{id:null,method:'ping'}),line('stdout',{id:null,result:{}}),
    line('stdout',{id:0.5,error:parseError}),line('stdout',{id:null,error:{code:-32700}}),
    line('stdout',{id:7,error:ordinaryError}),
  ]),{status:1,findings:[
    ...[0,1,2,3,4,5].map(row=>({code:'INVALID_MESSAGE',row})),{code:'UNMATCHED_RESPONSE',row:6},
  ]});
});
