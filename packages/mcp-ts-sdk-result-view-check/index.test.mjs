import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
function run(rows){
 const dir=mkdtempSync(join(tmpdir(),'mcp-progress-'));
 try{
  const path=join(dir,'in.json');
  writeFileSync(path,JSON.stringify(rows));
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),path],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const input=pairs=>({version:'2026-07-28',pairs});
const pair=(wire,client,method='tools/call')=>({method,raw:{view:'raw',result:{resultType:'complete',...wire}},client:{view:'client',result:client}});
test('only the top-level discriminator projects out across saved result methods',()=>{
 const nested={resultType:'synthetic-field',text:'synthetic'};
 assert.deepEqual(run(input([
  pair({structuredContent:nested,content:[]},{content:[],structuredContent:nested}),
  pair({messages:[]},{messages:[]},'prompts/get'),
  pair({contents:[],ttlMs:0,cacheScope:'private'},{contents:[],ttlMs:0,cacheScope:'private'},'resources/read'),
 ])),[0,{findings:[]}]);
});
test('explicitly absent view and genuine application fields are distinct',()=>{
 const noView=pair({content:[]},{content:[]});
 delete noView.client.view;
 const data=pair({content:[],_meta:{'private-marker':true}},{added:123,_meta:{}});
 assert.deepEqual(run(input([noView,data])),[1,{findings:[
  {code:'EXPLICIT_VIEWS_REQUIRED',index:0},{code:'CLIENT_FIELD_MISSING',index:1},
  {code:'CLIENT_FIELD_CHANGED',index:1},{code:'CLIENT_FIELD_ADDED',index:1},
 ]}]);
});
test('retained client discriminator and noncomplete fixture produce different findings',()=>{
 const interim=pair({},{});interim.raw.result.resultType='input_required';
 assert.deepEqual(run(input([pair({},{resultType:'complete'}),interim])),[1,{findings:[
  {code:'CLIENT_DISCRIMINATOR_PRESENT',index:0},{code:'INVALID_COMPLETE_RESULT_PAIR',index:1},
 ]}]);
});
test('out-of-profile methods or depth fail with fixed error',()=>{
 assert.deepEqual(run(input([pair({},{} ,'server/discover')])),[2,{code:'INVALID_INPUT'}]);
 let nested={};
 for(let i=0;i<40;i++) nested={nested};
 assert.deepEqual(run(input([pair({nested},{nested})])),[2,{code:'INVALID_INPUT'}]);
});
