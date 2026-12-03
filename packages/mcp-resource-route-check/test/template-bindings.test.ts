import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
const example = fileURLToPath(new URL('../../examples/template-bindings.json', import.meta.url));
const template = 'app://example.invalid/teams/{team}/notes/{note}';
const uri = 'app://example.invalid/teams/private-team/notes/private-note';

function expectFile(path:string,status:number,findings:unknown[]){
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8'});
  assert.equal(result.status,status);
  assert.equal(result.stderr,'');
  assert.deepEqual(JSON.parse(result.stdout),{findings});
}

function expectFixture(fixture:unknown,status:number,findings:unknown[]){
  const directory=mkdtempSync(join(tmpdir(),'route-bindings-'));
  try{
    const path=join(directory,'private-fixture.json');
    writeFileSync(path,JSON.stringify(fixture));
    expectFile(path,status,findings);
  }finally{rmSync(directory,{recursive:true,force:true});}
}

test('bundled CLI fixture agrees with bindings and covers its route',()=>{
  expectFile(example,0,[]);
});

test('reports redacted findings for missing, extra, malformed and inconsistent bindings',()=>{
  const samples=[
    {uri,expectedRoute:0,bindings:{team:'private-team'}},
    {uri,expectedRoute:0,bindings:{team:'private-team',note:'private-note',extra:'private-value'}},
    {uri,expectedRoute:0,bindings:{team:'private-team',note:42}},
    {uri,expectedRoute:0,bindings:{team:'private-team',note:'other-note'}},
  ];
  expectFixture({templates:[template],samples,requireCoverage:true},1,[
    {code:'MISSING_TEMPLATE_BINDINGS',sample:0,expectedRoute:0},
    {code:'UNKNOWN_TEMPLATE_BINDINGS',sample:1,expectedRoute:0},
    {code:'INVALID_TEMPLATE_BINDINGS',sample:2,expectedRoute:0},
    {code:'TEMPLATE_BINDING_URI_MISMATCH',sample:3,expectedRoute:0},
    {code:'UNCOVERED_TEMPLATE',routes:[0]},
  ]);
});

test('valid bindings preserve ordinary static precedence',()=>{
  expectFixture({
    templates:[template],staticResources:[uri],
    samples:[{uri,expectedRoute:0,bindings:{team:'private-team',note:'private-note'}}],
  },1,[
    {code:'STATIC_RESOURCE_PRECEDES_TEMPLATE',staticResource:0,routes:[0]},
    {code:'SAMPLE_MATCHES_STATIC_RESOURCE',sample:0,expectedRoute:0,staticResource:0},
  ]);
});

test('bindings are bounded and template-only',()=>{
  expectFixture({templates:[template],samples:[{uri,expectedRoute:0,
    bindings:Object.fromEntries(Array.from({length:129},(_,index)=>['entry'+index,'example']))}]},1,
    [{code:'INVALID_TEMPLATE_BINDINGS',sample:0,expectedRoute:0}]);
  expectFixture({templates:[template],staticResources:[uri],
    samples:[{uri,expectedStaticResource:0,bindings:{}}]},2,[{code:'INVALID_FIXTURE'}]);
});
