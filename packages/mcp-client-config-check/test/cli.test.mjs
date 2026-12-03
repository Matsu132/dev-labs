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
function withInput(input,check){
  const directory=mkdtempSync(join(tmpdir(),'client-config-'));
  try{
    const path=join(directory,'synthetic-config.json');
    writeFileSync(path,typeof input==='string'?input:JSON.stringify(input));
    check(path);
  }finally{rmSync(directory,{recursive:true,force:true});}
}

test('both supported synthetic examples pass without running commands',()=>{
  expect(example('project.mcp.json'),0,[]);
  expect(example('desktop-config.json'),0,[]);
});

test('finds duplicate decoded server properties rather than using JSON last-wins behavior',()=>{
  const raw='{"mcpServers":{"sample":{"command":"node"},"\\u0073ample":{"url":"https://service.invalid/mcp"}}}';
  withInput(raw,path=>expect(path,1,[{code:'DUPLICATE_SERVER_NAME',server:1,previousServer:0}]));
});

test('classifies endpoint, transport, argument, local command, and secret-like fields by code only',()=>{
  withInput({mcpServers:{
    empty:{},
    mixed:{command:'node',url:'https://service.invalid'},
    remote:{type:'http',url:'http://service.invalid/mcp'},
    declared:{type:'stdio',url:'https://service.invalid'},
    local:{command:'fixtures/runner',args:[false],env:{DEMO_TOKEN:'synthetic-placeholder-only'}},
    invalid:{command:'',env:{DEMO_TOKEN:123}},
    invalidUrl:{url:'not an endpoint'},
  }},path=>expect(path,1,[
    {code:'SERVER_ENDPOINT_REQUIRED',server:0},
    {code:'CONFLICTING_SERVER_ENDPOINTS',server:1},
    {code:'REMOTE_URL_REQUIRES_HTTPS',server:2},
    {code:'INVALID_TRANSPORT',server:3},
    {code:'RELATIVE_STDIO_COMMAND',server:4},
    {code:'INVALID_ARGUMENTS',server:4},
    {code:'POSSIBLE_LITERAL_SECRET',server:4,key:'DEMO_TOKEN'},
    {code:'INVALID_COMMAND',server:5},
    {code:'INVALID_ENV',server:5},
    {code:'INVALID_URL',server:6},
  ]));
});

test('accepts documented loopback shapes and PATH/absolute commands without checking existence',()=>{
  withInput({mcpServers:{
    one:{url:'http://localhost:3000/mcp'},
    two:{url:'http://127.0.0.1/mcp'},
    three:{url:'http://[::1]/mcp'},
    pathCommand:{command:'node'},
    absoluteCommand:{command:'/synthetic/node'},
  }},path=>expect(path,0,[]));
});

test('invalid syntax, wrapper, duplicate non-server keys, and source bounds are redacted',()=>{
  const findings=[{code:'INVALID_CONFIG'}];
  for(const input of ['{',{servers:{}},'{"mcpServers":{"one":{"command":"node","command":"other"}}}',
    ' '.repeat(1024*1024+1)]){
    withInput(input,path=>expect(path,2,findings));
  }
  expect(undefined,2,findings);
});
