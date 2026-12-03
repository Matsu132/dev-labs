import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
const ack=(subscriptionId:unknown)=>({kind:'acknowledgment',subscriptionId});
const event=(subscriptionId:unknown)=>({kind:'event',subscriptionId});
function run(input:unknown, mode='--trace'){
 const directory=mkdtempSync(join(tmpdir(),'subscription-trace-'));
 const path=join(directory,'trace.json');
 try{
  writeFileSync(path,JSON.stringify(input));
  const result=spawnSync(process.execPath,[cli,mode,path],{encoding:'utf8',timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.signal,null);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/sensitive|subscriptionId|requestId/);
  return {status:result.status,report:JSON.parse(result.stdout) as unknown};
 }finally{rmSync(directory,{recursive:true,force:true});}
}

test('isolated trace accepts matching numeric zero and matching opaque strings',()=>{
 for(const requestId of [0,'sensitive-id']){
  const input={requestId,rows:[ack(requestId),{...event(requestId),sensitiveKey:'sensitive://uri'}]};
  assert.deepEqual(run(input),{status:0,report:{findings:[]}});
 }
});

test('missing, late, and repeated acknowledgment are distinct',()=>{
 assert.deepEqual(run({requestId:0,rows:[event(0)]}),{status:1,report:{findings:[
  {code:'MISSING_ACKNOWLEDGMENT',row:null},
 ]}});
 assert.deepEqual(run({requestId:0,rows:[event(0),ack(0),ack(0)]}),{status:1,report:{findings:[
  {code:'LATE_ACKNOWLEDGMENT',row:1},{code:'DUPLICATE_ACKNOWLEDGMENT',row:2},
 ]}});
});

test('wrong correlation is exact on both frame kinds and missing correlation is flagged',()=>{
 assert.deepEqual(run({requestId:0,rows:[ack('0'),event('sensitive-value'),{kind:'event'}]}),
  {status:1,report:{findings:[
   {code:'WRONG_CORRELATION',row:0},{code:'WRONG_CORRELATION',row:1},{code:'MISSING_CORRELATION',row:2},
  ]}});
});

test('malformed frames or trace produce exit 2',()=>{
 assert.deepEqual(run({requestId:0,rows:[ack(0),null,'sensitive',event(0.5),{kind:'unknown'},event(null)]}),
  {status:2,report:{findings:[
   {code:'INVALID_FRAME',row:1},{code:'INVALID_FRAME',row:2},{code:'INVALID_FRAME',row:3},
   {code:'INVALID_FRAME',row:4},{code:'INVALID_FRAME',row:5},
  ]}});
 assert.deepEqual(run({requestId:9007199254740992,rows:[]}),
  {status:2,report:{findings:[{code:'INVALID_TRACE',row:null}]}});
});

test('opt-in events require both filters and compare resource URIs exactly',()=>{
 const uri='sensitive://resource';
 const permitted={
  requestId:0,
  requested:{toolsListChanged:true,resourceSubscriptions:[uri,'sensitive://other']},
  honored:{toolsListChanged:true,resourceSubscriptions:[uri]},
  rows:[ack(0),{...event(0),eventType:'toolsListChanged'},{...event(0),eventType:'resourceUpdated',uri}],
 };
 assert.deepEqual(run(permitted,'--trace-events'),{status:0,report:{findings:[]}});
 const withMismatches={
  ...permitted,
  rows:[...permitted.rows,
   {...event(0),eventType:'promptsListChanged'},
   {...event(0),eventType:'resourceUpdated',uri:'sensitive://other'},
   {...event(0),eventType:'resourceUpdated',uri:uri.toUpperCase()},
  ],
 };
 assert.deepEqual(run(withMismatches,'--trace-events'),{status:1,report:{findings:[
  {code:'EVENT_NOT_REQUESTED',row:3},{code:'EVENT_NOT_HONORED',row:4},{code:'EVENT_NOT_REQUESTED',row:5},
 ]}});
 assert.deepEqual(run(withMismatches),{status:0,report:{findings:[]}});
});

test('event check distinguishes malformed and unsupported inputs and preserves correlation findings',()=>{
 const fixture={requestId:0,requested:{},honored:{},rows:[ack(0)]};
 assert.deepEqual(run({...fixture,requested:{toolsListChanged:'wrong'}},'--trace-events'),
  {status:2,report:{findings:[{code:'INVALID_EVENT_FILTERS',row:null}]}});
 const rows=[ack(0),{...event(1),eventType:'sensitive-extension'},{...event(0),eventType:'resourceUpdated'},event(0)];
 assert.deepEqual(run({...fixture,rows},'--trace-events'),{status:2,report:{findings:[
  {code:'WRONG_CORRELATION',row:1},{code:'UNSUPPORTED_EVENT_TYPE',row:1},
  {code:'INVALID_EVENT',row:2},{code:'INVALID_EVENT',row:3},
 ]}});
 assert.deepEqual(run({requestId:0,rows:[ack(0),event(0)]}),{status:0,report:{findings:[]}});
});

const savedRequest={jsonrpc:'2.0',id:0,method:'subscriptions/listen',params:{
 notifications:{toolsListChanged:true,resourceSubscriptions:['sensitive://record']},
}};
const wire=(method:string,params:Record<string,unknown>={},id:unknown=0)=>({
 jsonrpc:'2.0',method,params:{...params,_meta:{'io.modelcontextprotocol/subscriptionId':id}},
});
const wireAck=wire('notifications/subscriptions/acknowledged',{notifications:savedRequest.params.notifications});

test('saved RPC notifications handle zero IDs and check the negotiated event filters',()=>{
 const rows=[wireAck,wire('notifications/tools/list_changed',{ignored:'sensitive-payload'}),wire('notifications/resources/updated',{uri:'sensitive://record'})];
 assert.deepEqual(run({request:savedRequest,notifications:rows},'--trace-rpc'),{status:0,report:{findings:[]}});
 const bad=[...rows,wire('notifications/tools/list_changed',{},'0'),wire('notifications/resources/updated',{uri:'sensitive://wrong'})];
 assert.deepEqual(run({request:savedRequest,notifications:bad},'--trace-rpc'),{status:1,report:{findings:[
  {code:'WRONG_CORRELATION',row:3},{code:'EVENT_NOT_REQUESTED',row:4},
 ]}});
 const reordered=[rows[1],rows[0],rows[2]];
 assert.deepEqual(run({request:savedRequest,notifications:reordered},'--trace-rpc'),
  {status:1,report:{findings:[{code:'LATE_ACKNOWLEDGMENT',row:1}]}});
});

test('saved RPC notifications reject malformed or unsupported envelopes with redacted row indexes',()=>{
 assert.deepEqual(run({request:{...savedRequest,id:null},notifications:[wireAck]},'--trace-rpc'),
  {status:2,report:{findings:[{code:'INVALID_TRACE',row:null}]}});
 const invalid=[
  wireAck,
  wire('sensitive-unsupported-method'),
  {...wire('notifications/tools/list_changed'),id:0},
  {jsonrpc:'2.0',id:0,result:{resultType:'complete'}},
  wire('notifications/subscriptions/acknowledged',{notifications:'sensitive-invalid-filter'}),
 ];
 assert.deepEqual(run({request:savedRequest,notifications:invalid},'--trace-rpc'),{status:2,report:{findings:[
  {code:'UNSUPPORTED_EVENT_TYPE',row:1},{code:'INVALID_FRAME',row:2},
  {code:'INVALID_FRAME',row:3},{code:'INVALID_EVENT_FILTERS',row:4},
 ]}});
});

test('saved lifecycle validates row structure after termination before reporting order',()=>{
 const completion={kind:'completion',subscriptionId:0};
 const rows=[ack(0),completion,
  {kind:'completion',subscriptionId:null},
  {kind:'transport-interrupted',subscriptionId:'sensitive-id'},
  {kind:'event',subscriptionId:{}},
  {kind:'event'},
  {kind:'capture-ended'},
  event(0),
 ];
 assert.deepEqual(run({requestId:0,rows},'--trace-lifecycle'),{status:2,report:{findings:[
  {code:'INVALID_FRAME',row:2},{code:'INVALID_FRAME',row:3},{code:'INVALID_FRAME',row:4},
  {code:'MISSING_CORRELATION',row:5},{code:'DUPLICATE_TERMINAL_MARKER',row:6},
  {code:'ROW_AFTER_TERMINAL_MARKER',row:7},
 ]}});
});
