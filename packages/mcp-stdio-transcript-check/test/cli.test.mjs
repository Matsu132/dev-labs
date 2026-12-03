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
