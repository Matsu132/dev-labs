import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test,type TestContext} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
const templates=['app://host/users/{id}','app://host/jobs/{id}'];
function run(t:TestContext,fixture:unknown,flags:string[]=[]){
  const dir=mkdtempSync(join(tmpdir(),'resource-route-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'fixture.json');
  writeFileSync(path,JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,...flags,path],{encoding:'utf8',timeout:5000});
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

test('comparison distinguishes lost, ambiguous, and different unique matches by index',t=>{
  const before={templates:['app://host/lost/{id}','app://host/ambiguous/{id}','app://host/moved/{id}']};
  const after={templates:['app://host/ambiguous/{id}','app://host/ambiguous/one','app://host/moved/one']};
  const samples=['app://host/lost/one','app://host/ambiguous/one','app://host/moved/one'];
  assert.deepEqual(run(t,{before,after,samples},['--compare']),{status:1,report:{findings:[
    {code:'SAMPLE_MATCH_MISSING',sample:0,before:{routes:[0]},after:{routes:[]}},
    {code:'SAMPLE_MATCH_AMBIGUOUS',sample:1,before:{routes:[1]},after:{routes:[0,1]}},
    {code:'SAMPLE_ROUTE_CHANGED',sample:2,before:{routes:[2]},after:{routes:[2]}},
  ]}});
});

test('comparison ignores reorder including ambiguity and static indexes',t=>{
  const before={templates:['app://host/users/{id}','app://host/jobs/{id}','app://host/users/me'],
    staticResources:['app://host/status','app://host/hours']};
  const after={templates:[...before.templates].reverse(),staticResources:[...before.staticResources].reverse()};
  const samples=['app://host/users/me','app://host/users/42','app://host/status','app://host/missing'];
  assert.deepEqual(run(t,{before,after,samples},['--compare']),{status:0,report:{findings:[]}});
});

test('comparison preserves exact static precedence on both sides',t=>{
  const before={templates,staticResources:['app://host/jobs/7']};
  const after={templates,staticResources:['app://host/users/42']};
  const samples=['app://host/users/42','app://host/jobs/7'];
  assert.deepEqual(run(t,{before,after,samples},['--compare']),{status:1,report:{findings:[
    {code:'SAMPLE_ROUTE_CHANGED',sample:0,before:{routes:[0]},after:{routes:[],staticResource:0}},
    {code:'SAMPLE_ROUTE_CHANGED',sample:1,before:{routes:[],staticResource:0},after:{routes:[1]}},
  ]}});
});

test('comparison rejects malformed definitions and samples without partial findings',t=>{
  const before={templates};
  const after={templates:[templates[1]]};
  for(const fixture of [
    {before,after:undefined,samples:[]},
    {before,after:{templates:['app://host/{+path}']},samples:[]},
    {before,after:{templates,staticResources:['app://host/{id}']},samples:[]},
    {before,after,samples:['app://host/users/42','app://host/%34']},
    {before,after,samples:[{uri:'app://host/users/42',expectedRoute:0}]},
    {before,after,samples:Array.from({length:1001},()=> 'app://host/users/42')},
  ]){
    assert.deepEqual(run(t,fixture,['--compare']),{status:2,report:{findings:[{code:'INVALID_FIXTURE'}]}});
  }
});

test('a fixed assertion accepts the exact static index alongside existing sample types',t=>{
  const staticResources=['app://host/status','app://host/hours'];
  const samples=[{uri:'app://host/hours',expectedStaticResource:1},
    {uri:'app://host/users/42',expectedRoute:0},'app://host/jobs/7'];
  assert.deepEqual(run(t,{templates,staticResources,samples,requireCoverage:true}),{
    status:0,report:{findings:[]},
  });
});

test('fixed assertions distinguish wrong fixed targets, template fallback, and no match',t=>{
  const staticResources=['app://host/status','app://host/hours'];
  const samples=['app://host/hours','app://host/users/42','app://host/absent']
    .map(uri=>({uri,expectedStaticResource:0}));
  assert.deepEqual(run(t,{templates:[templates[0]],staticResources,samples,requireCoverage:true}),{
    status:1,report:{findings:[
      {code:'UNEXPECTED_STATIC_RESOURCE',sample:0,expectedStaticResource:0,staticResource:1},
      {code:'EXPECTED_STATIC_RESOURCE_MATCHED_TEMPLATE',sample:1,expectedStaticResource:0,routes:[0]},
      {code:'EXPECTED_STATIC_RESOURCE_UNMATCHED',sample:2,expectedStaticResource:0,routes:[]},
      {code:'UNCOVERED_TEMPLATE',routes:[0]},
    ]},
  });
});

test('static assertions include all ambiguous fallback indexes without counting coverage',t=>{
  const staticResources=['app://host/status'];
  const samples=[{uri:'app://host/users/me',expectedStaticResource:0}];
  assert.deepEqual(run(t,{templates:[templates[0],'app://host/users/me'],staticResources,samples}),{
    status:1,report:{findings:[
      {code:'OVERLAPPING_TEMPLATES',routes:[0,1]},
      {code:'EXPECTED_STATIC_RESOURCE_MATCHED_TEMPLATE',sample:0,expectedStaticResource:0,routes:[0,1]},
    ]},
  });
});

test('fixed assertions reject invalid indexes and dual assertions',t=>{
  const uri='app://host/status';
  for(const sample of [
    ...[undefined,-1,0.5,1,'0',null].map(expectedStaticResource=>({uri,expectedStaticResource})),
    {uri,expectedRoute:0,expectedStaticResource:0},
  ]){
    assert.deepEqual(run(t,{templates,staticResources:[uri],samples:[sample]}),{
      status:2,report:{findings:[{code:'INVALID_FIXTURE'}]},
    });
  }
  assert.deepEqual(run(t,{templates,samples:[{uri,expectedStaticResource:0}]}),{
    status:2,report:{findings:[{code:'INVALID_FIXTURE'}]},
  });
});
