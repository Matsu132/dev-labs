import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test,type TestContext} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
const templates=['app://host/users/{id}','app://host/jobs/{id}'];
function run(t:TestContext,fixture:unknown){
  const dir=mkdtempSync(join(tmpdir(),'resource-route-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'fixture.json');
  writeFileSync(path,JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/app:\/\//);
  return {status:result.status,report:JSON.parse(result.stdout) as unknown};
}

test('a correct indexed assertion and a string sample both count toward coverage',t=>{
  const samples=[{uri:'app://host/users/42',expectedRoute:0},'app://host/jobs/7'];
  assert.deepEqual(run(t,{templates,samples,requireCoverage:true}),{status:0,report:{findings:[]}});
});

test('a wrong unique route reports indexes and does not cover either route',t=>{
  const samples=[{uri:'app://host/jobs/7',expectedRoute:0}];
  assert.deepEqual(run(t,{templates,samples,requireCoverage:true}),{status:1,report:{findings:[
    {code:'UNEXPECTED_SAMPLE_ROUTE',sample:0,expectedRoute:0,actualRoute:1},
    {code:'UNCOVERED_TEMPLATE',routes:[0]},
    {code:'UNCOVERED_TEMPLATE',routes:[1]},
  ]}});
});

test('indexed samples preserve the existing ambiguity and no-match findings',t=>{
  const samples=[{uri:'app://host/users/me',expectedRoute:1},{uri:'app://host/jobs/7',expectedRoute:0}];
  assert.deepEqual(run(t,{templates:[templates[0],'app://host/users/me'],samples}),{status:1,report:{findings:[
    {code:'OVERLAPPING_TEMPLATES',routes:[0,1]},
    {code:'AMBIGUOUS_SAMPLE',sample:0,routes:[0,1]},
    {code:'UNMATCHED_SAMPLE',sample:1,routes:[]},
  ]}});
});

test('missing, non-integer and out-of-range indexes are invalid fixture input',t=>{
  for(const expectedRoute of [undefined,-1,0.5,2,'0',null]){
    const samples=[{uri:'app://host/users/42',expectedRoute}];
    assert.deepEqual(run(t,{templates,samples}),{status:2,report:{findings:[{code:'INVALID_FIXTURE'}]}});
  }
});

test('indexed samples preserve the restricted URI syntax',t=>{
  const samples=[{uri:'app://host/users/%34',expectedRoute:0}];
  assert.deepEqual(run(t,{templates,samples}),{status:2,report:{findings:[{code:'INVALID_FIXTURE'}]}});
});

test('static precedence is reported separately from template overlap and does not count toward coverage',t=>{
  const staticResources=['app://host/users/me','app://host/status'];
  const samples=['app://host/users/me','app://host/status'];
  assert.deepEqual(run(t,{templates:[templates[0],'app://host/users/me'],staticResources,samples,requireCoverage:true}),{
    status:1,report:{findings:[
      {code:'OVERLAPPING_TEMPLATES',routes:[0,1]},
      {code:'STATIC_RESOURCE_PRECEDES_TEMPLATE',staticResource:0,routes:[0,1]},
      {code:'UNCOVERED_TEMPLATE',routes:[0]},
      {code:'UNCOVERED_TEMPLATE',routes:[1]},
    ]},
  });
});

test('an exact static sample fails an expected-template assertion using indexes only',t=>{
  const uri='app://host/users/me';
  assert.deepEqual(run(t,{templates,staticResources:[uri],samples:[{uri,expectedRoute:0}]}),{
    status:1,report:{findings:[
      {code:'STATIC_RESOURCE_PRECEDES_TEMPLATE',staticResource:0,routes:[0]},
      {code:'SAMPLE_MATCHES_STATIC_RESOURCE',sample:0,expectedRoute:0,staticResource:0},
    ]},
  });
});

test('non-overlapping static samples coexist with normal template samples',t=>{
  const uri='app://host/status';
  const samples=[uri,'app://host/users/42','app://host/jobs/7'];
  assert.deepEqual(run(t,{templates,staticResources:[uri],samples,requireCoverage:true}),{
    status:0,report:{findings:[]},
  });
  const legacy={templates,samples:['app://host/users/42','app://host/jobs/7'],requireCoverage:true};
  assert.deepEqual(run(t,legacy),run(t,{...legacy,staticResources:[]}));
  assert.deepEqual(run(t,{templates,samples:[uri]}),{
    status:1,report:{findings:[{code:'UNMATCHED_SAMPLE',sample:0,routes:[]}]},
  });
});

test('malformed or oversize static lists fail as invalid fixtures',t=>{
  for(const staticResources of [null,'app://host/status',[42],['app://host/{id}'],['app://host/%34'],
    ['app://host/status','app://host/status'],Array.from({length:201},(_,i)=>'app://host/static/'+i)]){
    assert.deepEqual(run(t,{templates,staticResources,samples:[]}),{status:2,report:{findings:[{code:'INVALID_FIXTURE'}]}});
  }
});
