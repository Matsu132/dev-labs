import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test,type TestContext} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/saved-lists.js',import.meta.url));
function check(t:TestContext,resources:unknown,templates:unknown){
  const dir=mkdtempSync(join(tmpdir(),'saved-resource-lists-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const first=join(dir,'private-resources.json'),second=join(dir,'private-templates.json');
  for(const [file,value] of [[first,resources],[second,templates]] as const){
    writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));
  }
  const result=spawnSync(process.execPath,[cli,first,second],{encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/app:\/\/|private-/);
  return {status:result.status,report:JSON.parse(result.stdout) as unknown};
}
const resources={resources:[{uri:'app://host/users/me'}]};
const templates={resourceTemplates:[{uriTemplate:'app://host/users/{id}'}]};

test('an enumerated template instance is a sample, never a fixed static registration',t=>{
  assert.deepEqual(check(t,resources,templates),{status:0,report:{findings:[]}});
  assert.deepEqual(check(t,resources,{resourceTemplates:[]}),{status:1,report:{findings:[
    {code:'UNMATCHED_SAMPLE',sample:0,routes:[]},
  ]}});
});

test('template overlap and an ambiguous listed sample use the existing redacted findings',t=>{
  assert.deepEqual(check(t,resources,{resourceTemplates:[...templates.resourceTemplates,{uriTemplate:'app://host/users/me'}]}),{
    status:1,report:{findings:[
      {code:'OVERLAPPING_TEMPLATES',routes:[0,1]},
      {code:'AMBIGUOUS_SAMPLE',sample:0,routes:[0,1]},
    ]},
  });
});

test('partial lists are rejected even when the continuation is empty',t=>{
  const invalid={status:2,report:{findings:[{code:'INVALID_FIXTURE'}]}};
  assert.deepEqual(check(t,{...resources,nextCursor:''},templates),invalid);
  assert.deepEqual(check(t,resources,{...templates,nextCursor:'private-cursor'}),invalid);
  assert.deepEqual(check(t,resources,{...templates,nextCursor:null}),invalid);
});

test('oversized, malformed and wrapped results fail without emitting input strings',t=>{
  const invalid={status:2,report:{findings:[{code:'INVALID_FIXTURE'}]}};
  for(const bad of ['{',{result:resources},{resources:[{uri:7}]},
    {resources:[{uri:'app://host/%ab'}]},
    {resources:Array.from({length:1001},()=>({uri:'app://host/users/me'}))},
    ' '.repeat(4*1024*1024+1),
  ])assert.deepEqual(check(t,bad,templates),invalid);
  assert.deepEqual(check(t,resources,{resourceTemplates:[{uriTemplate:7}]}),invalid);
  assert.deepEqual(check(t,resources,{resourceTemplates:Array.from({length:201},()=>({uriTemplate:'app://host/{id}'}))}),invalid);
});
