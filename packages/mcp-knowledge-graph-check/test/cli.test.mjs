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
  const output=spawnSync(process.execPath,[cli,...(path?[path]:[])],{encoding:'utf8'});
  assert.equal(output.status,exit);
  assert.equal(output.stderr,'');
  assert.equal(output.stdout,JSON.stringify({findings})+'\n');
}
function withFixture(input,callback){
  const folder=mkdtempSync(join(tmpdir(),'kg-fixture-'));
  try{
    const file=join(folder,'private-fixture.json');
    writeFileSync(file,typeof input==='string'?input:JSON.stringify(input));
    callback(file);
  }finally{rmSync(folder,{recursive:true,force:true});}
}

test('opposite directed edges remain distinct in a clean graph',()=>{
  expect(example('valid.json'),0,[]);
});
test('all named defects are deterministic and output no fixture values',()=>{
  expect(example('invalid.json'),1,[
    {code:'DUPLICATE_ENTITY_NAME',entity:2,previousEntity:0},
    {code:'MISSING_REQUIRED_OBSERVATIONS',entity:2},
    {code:'DUPLICATE_RELATION',relation:2,previousRelation:0},
    {code:'UNKNOWN_RELATION_ENDPOINT',relation:3,endpoint:'from'},
    {code:'UNKNOWN_RELATION_ENDPOINT',relation:3,endpoint:'to'},
    {code:'RELATION_TYPE_VARIANT',relation:3,previousRelation:0},
  ]);
});
test('empty observations are allowed by default; names are exact',()=>{
  withFixture({entities:[
    {name:'Sample',entityType:'location',observations:[]},
    {name:'sample',entityType:'location',observations:['unreported value']},
  ],relations:[]},path=>expect(path,0,[]));
});
test('shape failures replace integrity findings and never echo malformed observation values',()=>{
  withFixture({entities:[{name:'sample',entityType:'object',observations:[{}]}],relations:[]},path=>
    expect(path,2,[{code:'INVALID_ENTITY',entity:0}]));
  withFixture({entities:[],relations:[{from:'missing',to:'missing',relationType:'has'},{to:'missing'}]},path=>
    expect(path,2,[{code:'INVALID_RELATION',relation:1}]));
});
test('bounds and malformed JSON return redacted errors',()=>{
  for(const input of ['{',' '.repeat(4*1024*1024+1),{entities:Array(4097).fill(null),relations:[]}]){
    withFixture(input,path=>expect(path,2,[{code:'INVALID_FIXTURE'}]));
  }
  expect(undefined,2,[{code:'INVALID_FIXTURE'}]);
});
