import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const fixture=name=>fileURLToPath(new URL('../examples/'+name,import.meta.url));

function expect(args,exit,findings){
  const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify({findings})+'\n');
}
function withInput(input,run){
  const dir=mkdtempSync(join(tmpdir(),'transcript-share-'));
  try{
    const path=join(dir,'synthetic-transcript.txt');
    writeFileSync(path,input);
    run(path);
  }finally{rmSync(dir,{recursive:true,force:true});}
}
test('a plain synthetic transcript exits clean with explicit empty findings',()=>{
  expect([fixture('clean.txt')],0,[]);
});
test('inert marker fixture reports each category by line and deduplicates same-line prefixes',()=>{
  expect([fixture('synthetic-markers.txt')],1,[
    {code:'PRIVATE_KEY_HEADER',line:1},
    {code:'KEY_PREFIX_MARKER',line:2},
    {code:'KEY_PREFIX_MARKER',line:3},
    {code:'KEY_PREFIX_MARKER',line:4},
    {code:'SENSITIVE_ASSIGNMENT',line:5},
    {code:'BEARER_HEADER',line:6},
    {code:'URL_USERINFO',line:7},
  ]);
});
test('JSONL checks decoded string values and structured field names by physical line',()=>{
  const rows=[
    {kind:'note',message:'synthetic annotation'},
    {context:{apiKey:'SYNTHETIC-MARKER-ONLY'},headers:{authorization:'Bearer SYNTHETIC-MARKER-ONLY'}},
    {entry:['sk-SYNTHETIC.MARKER','ghp_SYNTHETIC.MARKER']},
  ];
  withInput(rows.map(row=>JSON.stringify(row)).join('\r\n'),path=>expect(['--jsonl',path],1,[
    {code:'SENSITIVE_ASSIGNMENT',line:2},{code:'BEARER_HEADER',line:2},{code:'KEY_PREFIX_MARKER',line:3},
  ]));
});
test('malformed JSONL discards earlier results and returns only the bad line',()=>{
  withInput('{"token":"SYNTHETIC-MARKER-ONLY"}\n{\n',path=>expect(['--jsonl',path],2,[
    {code:'INVALID_TRANSCRIPT',line:2},
  ]));
});
test('bounds, invalid UTF-8 and invalid invocation do not print input or paths',()=>{
  withInput('x'.repeat(65537),path=>expect([path],2,[{code:'INVALID_TRANSCRIPT',line:1}]));
  withInput(' '.repeat(4*1024*1024+1),path=>expect([path],2,[{code:'INVALID_TRANSCRIPT',line:null}]));
  withInput(Buffer.from([0xff]),path=>expect([path],2,[{code:'INVALID_TRANSCRIPT',line:null}]));
  expect([],2,[{code:'INVALID_TRANSCRIPT',line:null}]);
});

test('duplicate JSONL keys, including escaped aliases and nested keys, fail with only a line',()=>{
  const bad=[
    '{"label":"FIRST-DEMO","label":"SECOND-DEMO"}',
    '{"outer":{"label":"FIRST-DEMO","\\u006cabel":"SECOND-DEMO"}}',
    '{"left":[{"item":"FIRST-DEMO","item":"SECOND-DEMO"}]}',
  ];
  for(const row of bad){
    withInput('{"label":"valid harmless row"}\n'+row+'\n',path=>
      expect(['--jsonl',path],2,[{code:'INVALID_TRANSCRIPT',line:2}]));
  }
  withInput('{"left":[{"item":"one"},{"item":"two"}],"right":{"item":"three"}}',path=>
    expect(['--jsonl',path],0,[]));
});
