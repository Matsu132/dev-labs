import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
function check(fixture:unknown, requireAllRequested=false) {
  const directory=mkdtempSync(join(tmpdir(),'subscription-cli-'));
  const fixturePath=join(directory,'fixture.json');
  try {
    writeFileSync(fixturePath,JSON.stringify(fixture));
    const args=requireAllRequested?['--require-all-requested',fixturePath]:[fixturePath];
    const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
    assert.ifError(result.error);
    assert.equal(result.signal,null);
    assert.equal(result.stderr,'');
    return result;
  } finally {
    rmSync(directory,{recursive:true,force:true});
  }
}

test('strict policy fails a dropped core notification without modifying the report',()=>{
  const fixture={capabilities:{tools:{listChanged:true}},requested:{toolsListChanged:true},honored:{}};
  const usual=check(fixture);
  const strict=check(fixture,true);
  assert.equal(usual.status,0);
  assert.equal(strict.status,1);
  assert.equal(strict.stdout,usual.stdout);
  assert.match(strict.stdout,/"severity": "warning"/);
  assert.match(strict.stdout,/"code": "REQUEST_NOT_GRANTED"/);
});

test('strict policy fails a dropped resource without exposing its URI',()=>{
  const uri='example://synthetic/private-resource';
  const result=check({capabilities:{resources:{subscribe:true}},requested:{resourceSubscriptions:[uri]},honored:{}},true);
  assert.equal(result.status,1);
  assert.match(result.stdout,/"code": "REQUEST_NOT_GRANTED"/);
  assert.doesNotMatch(result.stdout,/private-resource/);
});

test('strict policy leaves unknown extension warnings alone',()=>{
  const result=check({capabilities:{},requested:{syntheticExtension:true},honored:{}},true);
  assert.equal(result.status,0);
  assert.match(result.stdout,/"code": "UNSUPPORTED_EXTENSION_FILTER"/);
});

test('strict policy preserves invalid input and unsupported grant exit statuses',()=>{
  const invalid=check({capabilities:{},requested:{toolsListChanged:'bad'},honored:{}},true);
  assert.equal(invalid.status,2);
  assert.match(invalid.stdout,/"code": "INVALID_FIXTURE"/);
  const unsupported=check({capabilities:{},requested:{},honored:{toolsListChanged:true}},true);
  assert.equal(unsupported.status,1);
  assert.match(unsupported.stdout,/"code": "UNSUPPORTED_GRANT"/);
});

function checkBoundedTrace(mode:string,fixture:unknown,raw=false){
 const directory=mkdtempSync(join(tmpdir(),'subscription-interleaved-'));
 const fixturePath=join(directory,'fixture.json');
 try{
  writeFileSync(fixturePath,raw?String(fixture):JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,mode,fixturePath],{encoding:'utf8',timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.signal,null);
  assert.equal(result.stderr,'');
  return {status:result.status,findings:(JSON.parse(result.stdout) as {findings:unknown[]}).findings};
 }finally{
  rmSync(directory,{recursive:true,force:true});
 }
}
const checkInterleaved=(fixture:unknown,raw=false)=>checkBoundedTrace('--trace-interleaved',fixture,raw);
const ack=(subscriptionId:unknown)=>({kind:'acknowledgment',subscriptionId});
const event=(subscriptionId:unknown)=>({kind:'event',subscriptionId});

test('interleaves acknowledgments and events by exact numeric or string ID',()=>{
 assert.deepEqual(checkInterleaved({requestIds:[0,'0'],rows:[ack('0'),event('0'),ack(0),event(0)]}),
  {status:0,findings:[]});
});

test('reports only row codes for a pre-ack event, unknown ID or duplicate acknowledgment',()=>{
 const known='synthetic-a',unknown='synthetic-extra';
 assert.deepEqual(checkInterleaved({requestIds:[known,0],rows:[ack(known),event(0),ack(unknown),ack(0),ack(0),event(known)]}),
  {status:1,findings:[{code:'EVENT_BEFORE_ACKNOWLEDGMENT',row:1},{code:'UNKNOWN_SUBSCRIPTION_ID',row:2},
   {code:'DUPLICATE_ACKNOWLEDGMENT',row:4}]});
});

test('reports missing acknowledgment without leaking an ID',()=>{
 assert.deepEqual(checkInterleaved({requestIds:['synthetic-a','synthetic-b'],rows:[ack('synthetic-a')]}),
  {status:1,findings:[{code:'MISSING_ACKNOWLEDGMENT',row:null}]});
});

test('distinguishes malformed or missing IDs from well-formed unknown identifiers',()=>{
 assert.deepEqual(checkInterleaved({requestIds:[0],rows:[ack(0),{kind:'event'},event(true),event('0'),{kind:'anything'}]}),
  {status:2,findings:[{code:'MISSING_CORRELATION',row:1},{code:'INVALID_FRAME',row:2},
   {code:'UNKNOWN_SUBSCRIPTION_ID',row:3},{code:'INVALID_FRAME',row:4}]});
});

test('requires a bounded list of unique declared IDs and a bounded fixture',()=>{
 const invalid={status:2,findings:[{code:'INVALID_TRACE',row:null}]};
 for(const fixture of [
  {requestIds:[],rows:[]},
  {requestIds:[0,0],rows:[]},
  {requestIds:['x'.repeat(129)],rows:[]},
  {requestIds:Array.from({length:33},(_,i)=>i),rows:[]},
  {requestIds:[0],rows:Array.from({length:2049},()=>event(0))},
 ]){
  assert.deepEqual(checkInterleaved(fixture),invalid);
 }
 assert.deepEqual(checkInterleaved(' '.repeat(256*1024+1),true),invalid);
 assert.deepEqual(checkInterleaved('{',true),invalid);
});

const lifecycle=(rows:unknown[],requestId:unknown=0)=>checkBoundedTrace('--trace-lifecycle',{requestId,rows});
const completion=(subscriptionId:unknown)=>({kind:'completion',subscriptionId});

test('accepts graceful completion and checks exact correlation',()=>{
 assert.deepEqual(lifecycle([ack(0),event(0),completion(0)]),{status:0,findings:[]});
 assert.deepEqual(lifecycle([ack(0),completion('0'),completion(0)]),
  {status:1,findings:[{code:'WRONG_CORRELATION',row:1}]});
});

test('distinguishes transport interruption, truncated capture and an unknown ending',()=>{
 for(const [kind,code] of [
  ['transport-interrupted','TRANSPORT_INTERRUPTED'],
  ['capture-ended','CAPTURE_ENDED'],
 ]){
  assert.deepEqual(lifecycle([ack(0),{kind}]),{status:1,findings:[{code,row:1}]});
 }
 assert.deepEqual(lifecycle([ack(0)]),{status:1,findings:[{code:'MISSING_TERMINAL_MARKER',row:null}]});
});

test('rejects duplicate, conflicting and late rows after a terminal marker',()=>{
 assert.deepEqual(lifecycle([ack(0),completion(0),event(0),completion(0),{kind:'transport-interrupted'}]),
  {status:1,findings:[{code:'ROW_AFTER_TERMINAL_MARKER',row:2},{code:'DUPLICATE_TERMINAL_MARKER',row:3},
   {code:'DUPLICATE_TERMINAL_MARKER',row:4}]});
 assert.deepEqual(lifecycle([ack(0),{kind:'capture-ended'},completion(0)]),
  {status:1,findings:[{code:'CAPTURE_ENDED',row:1},{code:'DUPLICATE_TERMINAL_MARKER',row:2}]});
});

test('rejects completion before acknowledgment and does not treat malformed terminal data as evidence',()=>{
 assert.deepEqual(lifecycle([completion(0),ack(0)]),{status:1,findings:[
  {code:'COMPLETION_BEFORE_ACKNOWLEDGMENT',row:0},{code:'ROW_AFTER_TERMINAL_MARKER',row:1},
  {code:'MISSING_ACKNOWLEDGMENT',row:null},
 ]});
 assert.deepEqual(lifecycle([ack(0),{kind:'transport-interrupted',subscriptionId:'synthetic'}]),
  {status:2,findings:[{code:'INVALID_FRAME',row:1},{code:'MISSING_TERMINAL_MARKER',row:null}]});
});

test('bounds lifecycle inputs and emits code and row only',()=>{
 const invalid={status:2,findings:[{code:'INVALID_TRACE',row:null}]};
 assert.deepEqual(lifecycle([ack(0)],'x'.repeat(129)),invalid);
 assert.deepEqual(lifecycle(Array.from({length:2049},()=>event(0))),invalid);
 assert.deepEqual(checkBoundedTrace('--trace-lifecycle',' '.repeat(256*1024+1),true),invalid);
});

test('legacy normalized mode does not require a lifecycle marker',()=>{
 assert.deepEqual(checkBoundedTrace('--trace',{requestId:0,rows:[ack(0),event(0)]}),{status:0,findings:[]});
});

function invoke(args:string[]){
  const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.signal,null);
  return result;
}

test('invalid argument counts print usage and exit 2',()=>{
  for(const args of [[],['--trace'],['first.json','second.json']]){
    const result=invoke(args);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/^Usage: check /);
  }
});

test('legacy modes distinguish unreadable fixtures from invalid JSON without exposing paths or input',()=>{
  const directory=mkdtempSync(join(tmpdir(),'subscription-cli-errors-'));
  const missing=join(directory,'missing.json');
  const malformed=join(directory,'malformed.json');
  try {
    writeFileSync(malformed,'{"synthetic-value":}');
    for(const flags of [[],['--require-all-requested'],['--trace'],['--trace-events'],['--trace-rpc']]){
      for(const [path,message] of [
        [missing,'Error: could not read fixture file.'],
        [malformed,'Error: fixture is not valid JSON.'],
      ]){
        const result=invoke([...flags,path]);
        assert.equal(result.status,2);
        assert.equal(result.stdout,'');
        assert.equal(result.stderr.trimEnd(),message);
      }
    }
  } finally {
    rmSync(directory,{recursive:true,force:true});
  }
});

test('bounded modes retain the structured invalid-trace report for file and JSON errors',()=>{
  const directory=mkdtempSync(join(tmpdir(),'subscription-cli-bounded-errors-'));
  const missing=join(directory,'missing.json');
  const malformed=join(directory,'malformed.json');
  try {
    writeFileSync(malformed,'{"synthetic-value":}');
    for(const mode of ['--trace-interleaved','--trace-lifecycle']){
      for(const path of [missing,malformed]){
        const result=invoke([mode,path]);
        assert.equal(result.status,2);
        assert.equal(result.stderr,'');
        assert.deepEqual(JSON.parse(result.stdout),{findings:[{code:'INVALID_TRACE',row:null}]});
      }
    }
  } finally {
    rmSync(directory,{recursive:true,force:true});
  }
});
