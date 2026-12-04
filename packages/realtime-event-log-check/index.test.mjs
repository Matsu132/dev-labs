import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const row=(type,fields={})=>({type,...fields});
const response=(type,id,lane)=>row('response.'+type,{response:{id},fixture_lane:lane});
const item=(type,item,previous_item_id)=>row('conversation.item.'+type,{item,previous_item_id});
function run(rows){
 const dir=mkdtempSync(join(tmpdir(),'realtime-fixture-'));
 try{
  const file=join(dir,'events.jsonl');
  writeFileSync(file,rows.map(r=>typeof r==='string'?r:JSON.stringify(r)).join('\n')+'\n');
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),file],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const start=row('session.created');
const end=row('fixture.session.closed');
test('clean session with observed call and independent out-of-band response',()=>{
 assert.deepEqual(run([row('error'),start,response('created','r','default'),response('created','other','out_of_band'),
  item('added',{type:'function_call',id:'i',call_id:'call',arguments:'ignored'},'root'),
  response('done','r'),item('added',{type:'function_call_output',id:'o',call_id:'call',output:'ignored'},'i'),
  response('done','other'),end]),[0,{findings:[]}]);
});
test('codes for all required findings without raw identifiers or arbitrary types',()=>{
 const rows=[row('session.updated'),start,
  item('added',{type:'function_call_output',id:'private-item',call_id:'private-call',output:'private-text'},'private-previous'),
  response('done','never'),response('created','a','default'),response('created','b','default'),end,row('private-type',{audio:'private-audio'})];
 assert.deepEqual(run(rows),[1,{findings:[
  {code:'EVENT_BEFORE_SESSION',line:1,type:'session.updated'},
  {code:'ITEM_PREDECESSOR_UNKNOWN',line:3,type:'conversation.item.added'},
  {code:'FUNCTION_OUTPUT_WITHOUT_CALL',line:3,type:'conversation.item.added'},
  {code:'RESPONSE_TERMINAL_WITHOUT_OPEN',line:4,type:'response.done'},
  {code:'DEFAULT_RESPONSE_OVERLAP',line:6,type:'response.created'},
  {code:'EVENT_AFTER_SESSION_BOUNDARY',line:8,type:'other'},
 ]}]);
});
test('cancel request is not a terminal; cancelled done closes lane',()=>{
 assert.deepEqual(run([start,response('created','one','default'),row('response.cancel',{response_id:'one'}),
  row('response.done',{response:{id:'one',status:'cancelled'}}),response('created','two','default'),response('done','two')]),[0,{findings:[]}]);
});
test('deleted predecessors do not remain available',()=>{
 assert.deepEqual(run([start,item('added',{type:'message',id:'first'}),row('conversation.item.deleted',{item_id:'first'}),
  item('create',{type:'message'},'first')]),[1,{findings:[{code:'ITEM_PREDECESSOR_UNKNOWN',line:4,type:'conversation.item.create'}]}]);
});
test('incomplete lane information is not treated as default',()=>{
 assert.deepEqual(run([start,response('created','one'),response('created','two'),response('done','one'),response('done','two')]),[0,{findings:[]}]);
});
test('malformed and oversized fixtures return fixed invalid code',()=>{
 assert.deepEqual(run([start,'{private']),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run([start,'x'.repeat(1024*1024)]),[2,{code:'INVALID_INPUT'}]);
});

test('blank and whitespace rows preserve physical finding lines',()=>{
 assert.deepEqual(run(['',' \t\r',start,'',row('response.done',{response:{id:'never-open'}}),' ']),[1,{findings:[
  {code:'RESPONSE_TERMINAL_WITHOUT_OPEN',line:5,type:'response.done'},
 ]}]);
});
test('record cap counts nonempty rows but an empty capture is still invalid',()=>{
 const fill=Array(8191).fill(row('session.updated'));
 assert.deepEqual(run([' ',start,...fill,'','\t']),[0,{findings:[]}]);
 assert.deepEqual(run([start,...fill,' ',row('session.updated')]),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run([' ','\t','']),[2,{code:'INVALID_INPUT'}]);
});
