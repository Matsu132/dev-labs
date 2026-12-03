import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const example=name=>fileURLToPath(new URL('../examples/'+name+'.json',import.meta.url));
function run(...args){
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
 assert.ifError(result.error);
 assert.equal(result.signal,null);
 assert.equal(result.stderr,'');
 return {exit:result.status,...JSON.parse(result.stdout)};
}
function supplied(data,raw=false){
 const dir=mkdtempSync(join(tmpdir(),'accessibility-snapshot-check-'));
 try{
  const path=join(dir,'synthetic-snapshot.json');
  writeFileSync(path,raw?data:JSON.stringify(data));
  return run(path);
 }finally{rmSync(dir,{force:true,recursive:true});}
}
const fixture=(nodes,maxNodes=8)=>({maxNodes,steps:[{nodes}]});

test('accepts a valid pair with exactly the allowed number of nodes',()=>{
 assert.deepEqual(run(example('valid-two-step')),{exit:0,findings:[]});
});

test('reports nested duplicate refs, blank names, budgets and a stale step-local assertion',()=>{
 assert.deepEqual(run(example('invalid-two-step')),{exit:1,findings:[
  {code:'EMPTY_INTERACTIVE_NAME',step:1,node:1,ref:'e2'},
  {code:'DUPLICATE_REFERENCE',step:1,node:2,firstNode:1,ref:'e2'},
  {code:'NODE_BUDGET_EXCEEDED',step:1,count:3},
  {code:'MISSING_REQUIRED_REFERENCE',step:1,ref:'e1'},
 ]});
});

test('checks all four required-name roles but allows unnamed structural roles',()=>{
 assert.deepEqual(supplied(fixture([
  {role:'button',ref:'e1'},{role:'link',name:''},{role:'textbox',name:' '},
  {role:'checkbox',name:'\t'},{role:'group'},{role:'button',name:'Synthetic button'},
 ])),{exit:1,findings:[
  {code:'EMPTY_INTERACTIVE_NAME',step:0,node:0,ref:'e1'},
  {code:'EMPTY_INTERACTIVE_NAME',step:0,node:1},
  {code:'EMPTY_INTERACTIVE_NAME',step:0,node:2},
  {code:'EMPTY_INTERACTIVE_NAME',step:0,node:3},
 ]});
});

test('does not assume references keep identity or must all survive across steps',()=>{
 const data={maxNodes:1,steps:[
  {nodes:[{role:'button',name:'Synthetic A',ref:'e1'}]},
  {nodes:[{role:'button',name:'Synthetic B',ref:'e1'}],requiredRefs:['e1']},
 ]};
 assert.deepEqual(supplied(data),{exit:0,findings:[]});
});

test('rejects invalid node/ref structures and never includes accessible text',()=>{
 assert.deepEqual(supplied(fixture([{role:'button',name:'undisclosed-accessible-name',ref:'unsupported ref'}])),
  {exit:2,findings:[{code:'INVALID_NODE',step:0,node:0}]});
 const data={maxNodes:1,steps:[{nodes:[],requiredRefs:['e1','e1']}]};
 assert.deepEqual(supplied(data),{exit:2,findings:[{code:'INVALID_STEP',step:0}]});
});

test('bounds nested depth, aggregate node count and fixture bytes',()=>{
 let nested={role:'group'};
 for(let i=0;i<64;i++)nested={role:'group',children:[nested]};
 const invalid={exit:2,findings:[{code:'INVALID_STEP_LIMIT',step:0}]};
 assert.deepEqual(supplied(fixture([nested])),invalid);
 assert.deepEqual(supplied(fixture([{role:'group',children:Array.from({length:2048},()=>({role:'group'}))}])),invalid);
 assert.deepEqual(supplied(' '.repeat(256*1024+1),true),{exit:2,findings:[{code:'INVALID_FIXTURE'}]});
 assert.deepEqual(supplied('{',true),{exit:2,findings:[{code:'INVALID_FIXTURE'}]});
 assert.deepEqual(run(),{exit:2,findings:[{code:'INVALID_ARGUMENTS'}]});
});
