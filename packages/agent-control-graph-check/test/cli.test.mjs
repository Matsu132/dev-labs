import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const example=name=>fileURLToPath(new URL('../examples/'+name,import.meta.url));
function expect(path,exit,findings){
  const result=spawnSync(process.execPath,[cli,...(path?[path]:[])],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify({findings})+'\n');
}
function withGraph(data,check){
  const folder=mkdtempSync(join(tmpdir(),'agent-graph-'));
  try{
    const path=join(folder,'synthetic.json');
    writeFileSync(path,typeof data==='string'?data:JSON.stringify(data));
    check(path);
  }finally{rmSync(folder,{recursive:true,force:true});}
}
test('conditional graph with a loop reaching a terminal passes',()=>{
  expect(example('valid.json'),0,[]);
});
test('reports each broken reference, branch, duplicate and reachability finding deterministically',()=>{
  expect(example('broken.json'),1,[
    {code:'DUPLICATE_NODE_ID',node:4,id:'loop',previousNode:1},
    {code:'UNKNOWN_TERMINAL',terminal:1},
    {code:'UNKNOWN_EDGE_NODE',edge:3,endpoint:'from'},
    {code:'UNKNOWN_EDGE_NODE',edge:4,endpoint:'to'},
    {code:'BRANCH_TARGET_NOT_AN_EDGE',edge:0,branch:1},
    {code:'UNKNOWN_BRANCH_NODE',edge:0,branch:2},
    {code:'EMPTY_BRANCH_LIST',edge:1},
    {code:'NO_PATH_TO_TERMINAL',node:0,id:'start'},
    {code:'NO_PATH_TO_TERMINAL',node:1,id:'loop'},
    {code:'UNREACHABLE_NODE',node:2,id:'done'},
    {code:'UNREACHABLE_NODE',node:3,id:'isolated'},
  ]);
});
test('checks unknown entry and reverse reachability independently',()=>{
  withGraph({nodes:[{id:'local',kind:'step'}],entry:'absent',terminals:[],edges:[]},path=>
    expect(path,1,[{code:'UNKNOWN_ENTRY'},{code:'NO_PATH_TO_TERMINAL',node:0,id:'local'}]));
});
test('excludes unrecognized node metadata, malformed shapes, and oversized input',()=>{
  const invalid=[{code:'INVALID_GRAPH'}];
  for(const data of ['{',' '.repeat(2*1024*1024+1),
    {nodes:[{id:'local',kind:'step',prompt:'inert example'}],entry:'local',terminals:[],edges:[]},
    {nodes:[{id:'local',kind:'step'}],entry:'local',terminals:[],edges:[{from:'local',to:'local',branches:Array(129).fill('local')}]}]){
    withGraph(data,path=>expect(path,2,invalid));
  }
  expect(undefined,2,invalid);
});
