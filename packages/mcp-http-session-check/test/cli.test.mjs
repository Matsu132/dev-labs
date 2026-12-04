import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const file=path=>fileURLToPath(new URL('../'+path,import.meta.url));
const run=path=>spawnSync(process.execPath,[file('src/cli.mjs'),path],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout);
const path='/private-fixture';
const historical='2025-11-25',modern='2026-07-28';
const version={'Mcp-Protocol-Version':historical};
const row=(method,requestHeaders=version,extra={})=>({method,path,status:200,requestHeaders,...extra});
async function fixture(t,value){
  const dir=await mkdtemp(join(tmpdir(),'saved-http-session-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const filename=join(dir,'private-saved.json');
  await writeFile(filename,Buffer.isBuffer(value)?value:JSON.stringify(value));
  return run(filename);
}

test('historical assignment, opaque SSE events, relative chronological anchor and DELETE pass',()=>{
  const r=run(file('examples/session.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{mode:'session',findings:[]});
});

test('drift is coded and redacts all input paths, values and event IDs',()=>{
  const r=run(file('examples/broken.json'));
  assert.equal(r.status,1);
  assert.deepEqual(data(r).findings,[
    {code:'MISSING_SESSION_ID',record:1,header:'Mcp-Session-Id'},
    {code:'SESSION_ID_MISMATCH',record:2,header:'Mcp-Session-Id'},
    {code:'DUPLICATE_EVENT_ID',record:3,event:1},
    {code:'DECREASING_EVENT_ID',record:3,event:2},
    {code:'UNKNOWN_LAST_EVENT_ID',record:4,header:'Last-Event-ID'},
    {code:'PROTOCOL_VERSION_CHANGED',record:5,header:'Mcp-Protocol-Version'},
    {code:'REQUEST_AFTER_TERMINATION',record:7,header:'Mcp-Session-Id'},
  ]);
  assert.doesNotMatch(r.stdout,/synthetic-|sample-|\/fixture|2025-/u);
  assert.equal(r.stderr,'');
});

test('historical stateless preserves opaque IDs and validates duplicate scope, anchor stream, and resume method',async t=>{
  const r=await fixture(t,{revision:historical,records:[
    row('POST',version,{stream:'stream-a',events:['zzz','aa']}),
    row('GET',{'mcp-protocol-version':historical,'last-event-id':'aa'},{stream:'stream-b',events:['aa']}),
    row('POST',{...version,'Last-Event-ID':'aa'}),
  ]});
  assert.equal(r.status,1);
  assert.deepEqual(data(r).findings.map(x=>x.code),[
    'LAST_EVENT_STREAM_MISMATCH','DUPLICATE_EVENT_ID','RESUME_REQUIRES_GET',
  ]);
  assert.equal(data(r).mode,'stateless');
});

test('negotiation baseline uses selected historical version rather than initial offer',async t=>{
  const r=await fixture(t,{revision:historical,records:[
    row('POST',{'MCP-Protocol-Version':modern},{initialize:true,negotiatedVersion:historical}),
    row('POST',version),
    row('DELETE',version,{status:405}),
    row('POST',version),
  ]});
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{mode:'stateless',findings:[]});
});

test('modern revision does not enforce legacy event order or sessions',async t=>{
  const r=await fixture(t,{revision:modern,records:[
    row('POST',{'Mcp-Protocol-Version':modern},{stream:'n',events:['z','z','a']}),
  ]});
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{mode:'stateless',findings:[]});
  const q=await fixture(t,{revision:modern,records:[
    row('POST',{}, {initialize:true}),
    row('GET',{'Last-Event-ID':'private-event','Mcp-Session-Id':'private-session'}),
    row('POST',version),
  ]});
  assert.equal(q.status,1);
  assert.deepEqual(data(q).findings.map(x=>x.code),[
    'LEGACY_INITIALIZE','MISSING_PROTOCOL_VERSION','MODERN_METHOD','SESSION_NOT_SUPPORTED','RESUMPTION_NOT_SUPPORTED','VERSION_FOR_REVISION',
  ]);
  assert.doesNotMatch(q.stdout,/private-/u);
});

test('invalid inputs fail atomically with redacted error',async t=>{
  for(const value of [Buffer.from([255]),Buffer.alloc(512*1024+1,32),
    {revision:historical,records:[row('POST',{'Authorization':'never-accept'})]},
    {revision:historical,records:[row('POST',{'Mcp-Session-Id':'duplicate','mcp-session-id':'duplicate'})]},
    {revision:historical,eventIds:'numeric',records:[row('GET',version,{stream:'n',events:['opaque']})]}]){
    const r=await fixture(t,value);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{mode:null,findings:[{code:'INVALID_FIXTURE',record:null}]});
  }
});

test('no-init baseline uses only known historical revisions, not modern or unknown dates',async t=>{
  const q=await fixture(t,{revision:historical,records:[
    row('GET',{'Mcp-Protocol-Version':modern}),
    row('POST',{'Mcp-Protocol-Version':'2025-11-26'}),
    row('POST',{'Mcp-Protocol-Version':'2025-06-18'}),
    row('POST',{'Mcp-Protocol-Version':'2025-06-18'}),
    row('POST',version),
  ]});
  assert.equal(q.status,1);
  assert.deepEqual(data(q),{mode:'stateless',findings:[
    {code:'VERSION_FOR_REVISION',record:0,header:'Mcp-Protocol-Version'},
    {code:'VERSION_FOR_REVISION',record:1,header:'Mcp-Protocol-Version'},
    {code:'PROTOCOL_VERSION_CHANGED',record:4,header:'Mcp-Protocol-Version'},
  ]});
  assert.doesNotMatch(q.stdout,/2026-07-28|2025-11-26/u);
});
