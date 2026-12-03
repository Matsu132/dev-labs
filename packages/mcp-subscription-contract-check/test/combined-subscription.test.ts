import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../src/combined-cli.js',import.meta.url));
const example=fileURLToPath(new URL('../../examples/combined-subscription.json',import.meta.url));
const baseline=()=>JSON.parse(readFileSync(example,'utf8')) as {
  capabilities:{tools:{listChanged:boolean}};
  honored:{toolsListChanged:boolean};
  rows:unknown[];
};

function expectFixture(path:string,exit:number,findings:unknown[]){
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify({findings})+'\n');
}

function withFixture(value:unknown,run:(path:string)=>void){
  const directory=mkdtempSync(join(tmpdir(),'subscription-combined-'));
  try{
    const path=join(directory,'private-fixture.json');
    writeFileSync(path,typeof value==='string'?value:JSON.stringify(value));
    run(path);
  }finally{rmSync(directory,{recursive:true,force:true});}
}

test('a supported grant and allowed events pass together',()=>{
  expectFixture(example,0,[]);
});

test('rejects an unsupported grant even when the event matches both filters',()=>{
  const value=baseline();
  value.capabilities.tools.listChanged=false;
  withFixture(value,path=>expectFixture(path,1,[{code:'UNSUPPORTED_GRANT',row:null}]));
});

test('warns when a request is dropped and distinguishes an actual unhonored event',()=>{
  const value=baseline();
  value.honored.toolsListChanged=false;
  withFixture(value,path=>expectFixture(path,1,[
    {code:'REQUEST_NOT_GRANTED',row:null},{code:'EVENT_NOT_HONORED',row:1},
  ]));
  value.rows.splice(1,1);
  withFixture(value,path=>expectFixture(path,0,[{code:'REQUEST_NOT_GRANTED',row:null}]));
});

test('malformed trace input takes precedence over incompatible grants; bounds stay redacted',()=>{
  const value=baseline();
  value.capabilities.tools.listChanged=false;
  value.rows[2]={kind:'event',subscriptionId:0};
  withFixture(value,path=>expectFixture(path,2,[{code:'INVALID_EVENT',row:2}]));
  value.rows=Array.from({length:2049},()=>({kind:'event',subscriptionId:0}));
  withFixture(value,path=>expectFixture(path,2,[{code:'INVALID_FIXTURE',row:null}]));
  withFixture(' '.repeat(262145),path=>expectFixture(path,2,[{code:'INVALID_FIXTURE',row:null}]));
});
