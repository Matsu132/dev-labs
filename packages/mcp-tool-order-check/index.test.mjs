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
const snapshot=(names,overrides={})=>({version:'2026-07-28',scope:'synthetic-marker',complete:true,method:'tools/list',result:{tools:names.map(name=>({name}))},...overrides});
const fixture=(a,b)=>({baseline:a,candidate:b});
test('identical order passes and swaps give only ordinal notes',()=>{
 assert.deepEqual(run(fixture(snapshot(['a','b']),snapshot(['a','b']))),[0,{status:'stable',findings:[]}]);
 assert.deepEqual(run(fixture(snapshot(['private-a','private-b','same']),snapshot(['private-b','private-a','same']))),[0,{status:'order_changed',findings:[{code:'TOOL_ORDER_CHANGED',index:0},{code:'TOOL_ORDER_CHANGED',index:1}]}]);
});
test('set changes and duplicate names are distinct',()=>{
 assert.deepEqual(run(fixture(snapshot(['a','b']),snapshot(['b','c']))),[0,{status:'set_changed',findings:[{code:'TOOL_SET_CHANGED'}]}]);
 assert.deepEqual(run(fixture(snapshot(['a','a']),snapshot(['b','b']))),[1,{status:'duplicate',findings:[{code:'DUPLICATE_TOOL_ORDINAL',snapshotIndex:0,index:1},{code:'DUPLICATE_TOOL_ORDINAL',snapshotIndex:1,index:1}]}]);
});
test('scope, incomplete page, cursor or revision make comparison unavailable',()=>{
 const baseline=snapshot(['a']);
 for(const b of [snapshot(['b'],{scope:'other'}),snapshot(['b'],{complete:false}),snapshot(['b'],{version:'2025-11-25'}),
  snapshot([],{result:{tools:[],nextCursor:'synthetic-marker'}})])
  assert.deepEqual(run(fixture(baseline,b)),[0,{status:'not_comparable',findings:[{code:'SNAPSHOT_NOT_COMPARABLE'}]}]);
});
test('invalid shapes and bounds return a fixed error',()=>{
 assert.deepEqual(run(fixture(snapshot(Array(1025).fill('a')),snapshot(['b']))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(fixture(snapshot(['']),snapshot(['b']))),[2,{code:'INVALID_INPUT'}]);
});
