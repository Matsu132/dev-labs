import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/grant-baseline-cli.js',import.meta.url));
const left='example://synthetic.invalid/left';
const right='example://synthetic.invalid/right';

function run(...args:string[]){
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
 assert.ifError(result.error);
 assert.equal(result.signal,null);
 assert.equal(result.stderr,'');
 return {exit:result.status,...JSON.parse(result.stdout) as {findings:unknown[]}};
}

function compare(baseline:unknown,candidate:unknown,rawCandidate=false){
 const dir=mkdtempSync(join(tmpdir(),'grant-baseline-'));
 try{
  const baselinePath=join(dir,'baseline.json'),candidatePath=join(dir,'candidate.json');
  writeFileSync(baselinePath,JSON.stringify(baseline));
  writeFileSync(candidatePath,rawCandidate?String(candidate):JSON.stringify(candidate));
  return run(baselinePath,candidatePath);
 }finally{rmSync(dir,{recursive:true,force:true});}
}

test('comparison ignores order, exact duplicates and absent versus false core flags',()=>{
 assert.deepEqual(compare({toolsListChanged:false,resourceSubscriptions:[left,right,left]},
  {resourceSubscriptions:[right,left,right]}),{exit:0,findings:[]});
});

test('removals fail and additions are reported separately without resource values',()=>{
 assert.deepEqual(compare({toolsListChanged:true,resourceSubscriptions:[left,left]},
  {promptsListChanged:true,resourceSubscriptions:[right,right]}),{exit:1,findings:[
   {code:'TOOLS_LIST_CHANGED_REMOVED',count:1},
   {code:'PROMPTS_LIST_CHANGED_ADDED',count:1},
   {code:'RESOURCE_SUBSCRIPTIONS_REMOVED',count:1},
   {code:'RESOURCE_SUBSCRIPTIONS_ADDED',count:1},
  ]});
});

test('additions alone are informational and count distinct string subscriptions',()=>{
 assert.deepEqual(compare({}, {resourcesListChanged:true,resourceSubscriptions:[left,right,left]}),
  {exit:0,findings:[{code:'RESOURCES_LIST_CHANGED_ADDED',count:1},{code:'RESOURCE_SUBSCRIPTIONS_ADDED',count:2}]});
});

test('resource subscription comparison is exact, not normalized',()=>{
 assert.deepEqual(compare({resourceSubscriptions:[left]}, {resourceSubscriptions:[left.toUpperCase()]}),
  {exit:1,findings:[{code:'RESOURCE_SUBSCRIPTIONS_REMOVED',count:1},{code:'RESOURCE_SUBSCRIPTIONS_ADDED',count:1}]});
});

test('wrong shapes or unsupported filters give generic side-specific errors',()=>{
 assert.deepEqual(compare({toolsListChanged:'yes'}, {}),{exit:2,findings:[{code:'INVALID_BASELINE'}]});
 assert.deepEqual(compare({}, {syntheticExtension:true}),{exit:2,findings:[{code:'INVALID_CANDIDATE'}]});
 assert.deepEqual(compare({}, '{',true),{exit:2,findings:[{code:'INVALID_CANDIDATE'}]});
 assert.deepEqual(run(),{exit:2,findings:[{code:'INVALID_ARGUMENTS'}]});
});

test('fixture bytes, resource list and individual string lengths are bounded',()=>{
 const invalid={exit:2,findings:[{code:'INVALID_CANDIDATE'}]};
 assert.deepEqual(compare({}, ' '.repeat(128*1024+1),true),invalid);
 assert.deepEqual(compare({}, {resourceSubscriptions:Array.from({length:257},()=>left)}),invalid);
 assert.deepEqual(compare({}, {resourceSubscriptions:['x'.repeat(2049)]}),invalid);
});
