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
function withExport(data,check){
  const folder=mkdtempSync(join(tmpdir(),'webmcp-export-'));
  try{
    const path=join(folder,'synthetic-local.json');
    writeFileSync(path,typeof data==='string'?data:JSON.stringify(data));
    check(path);
  }finally{rmSync(folder,{recursive:true,force:true});}
}
test('accepts multiple registrations, including optional fields in the dated draft',()=>{
  expect(example('valid.json'),0,[]);
});
test('each documented defect gets a stable code and arbitrary data is not echoed',()=>{
  expect(example('invalid.json'),1,[
    {code:'INVALID_TOOL_NAME',tool:0},
    {code:'DUPLICATE_TOOL_NAME',tool:2,name:'sample.lookup_1',previousTool:1},
    {code:'MISSING_DESCRIPTION',tool:2,name:'sample.lookup_1'},
    {code:'INVALID_INPUT_SCHEMA',tool:2,name:'sample.lookup_1'},
    {code:'UNSUPPORTED_DESCRIPTOR_FIELD',tool:2,name:'sample.lookup_1'},
    {code:'MISSING_DESCRIPTION',tool:3,name:'missing-description'},
    {code:'INVALID_INPUT_SCHEMA',tool:3,name:'missing-description'},
  ]);
});
test('enforces ASCII name boundaries and never treats execute as saved data',()=>{
  const item=name=>({name,description:'Synthetic label'});
  withExport({origin:'https://example.invalid',tools:[
    item('A'.repeat(128)),item('A'.repeat(129)),item('試'),item('valid\n'),
    {...item('safe'),execute:'inert marker',inputSchema:{type:'array'}},
  ]},path=>expect(path,1,[
    {code:'INVALID_TOOL_NAME',tool:1},{code:'INVALID_TOOL_NAME',tool:2},{code:'INVALID_TOOL_NAME',tool:3},
    {code:'INVALID_INPUT_SCHEMA',tool:4,name:'safe'},
    {code:'UNSUPPORTED_DESCRIPTOR_FIELD',tool:4,name:'safe'},
  ]));
});
test('rejects malformed envelope fields and bounds without reporting them',()=>{
  const bad=[{code:'INVALID_EXPORT'}];
  for(const value of ['{',{origin:'https://example.invalid/path',tools:[]},
    {origin:'https://example.invalid',tools:Array(257).fill({})},' '.repeat(1024*1024+1)]){
    withExport(value,path=>expect(path,2,bad));
  }
  expect(undefined,2,bad);
});
