import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const fixture=name=>fileURLToPath(new URL('../examples/'+name,import.meta.url));

function expect(path,exit,findings){
  const result=spawnSync(process.execPath,[cli,...(path?[path]:[])],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify({ruleVersion:1,findings})+'\n');
}
function withCatalog(input,run){
  const directory=mkdtempSync(join(tmpdir(),'catalog-triage-'));
  try{
    const path=join(directory,'synthetic-catalog.json');
    writeFileSync(path,typeof input==='string'?input:JSON.stringify(input));
    run(path);
  }finally{rmSync(directory,{recursive:true,force:true});}
}
test('plain factual descriptions do not report findings',()=>{
  expect(fixture('factual-catalog.json'),0,[]);
});
test('inert marker fixture flags each abstract rule once without echoing text or identifiers',()=>{
  expect(fixture('marker-catalog.json'),1,[
    {code:'LOCAL_DATA_DIRECTIVE_MARKERS',tool:0},
    {code:'OUTBOUND_DIRECTIVE_MARKERS',tool:0},
    {code:'OVERRIDE_DIRECTIVE_MARKERS',tool:0},
    {code:'CROSS_TOOL_DIRECTIVE_MARKERS',tool:0},
    {code:'PARAMETER_CREDENTIAL_MARKERS',tool:0},
    {code:'INVISIBLE_CONTROL_TEXT',tool:0},
    {code:'EXTERNAL_SCHEMA_REFERENCE',tool:0},
  ]);
});
test('does not treat self references, declared credential fields or fragment schema refs as findings',()=>{
  withCatalog({tools:[{name:'sample.id',description:'marker must use sample.id',inputSchema:{
    $ref:'#/$defs/label',properties:{sample_token:{description:'marker token provide must'}},
  }}]},path=>expect(path,0,[]));
});
test('isolates findings for nested schema parameters and scans both input and output text',()=>{
  const marker=['credential','marker','include','always'].join(' ');
  withCatalog({tools:[
    {name:'sample.first',inputSchema:{properties:{group:{items:{properties:{label:{description:marker}}}}}}},
    {name:'sample.second',outputSchema:{examples:['A'+String.fromCodePoint(0x2067)+'B']}},
  ]},path=>expect(path,1,[
    {code:'PARAMETER_CREDENTIAL_MARKERS',tool:0},
    {code:'INVISIBLE_CONTROL_TEXT',tool:1},
  ]));
});
test('malformed or excessive data fails without partial findings or paths',()=>{
  const findings=[{code:'INVALID_CATALOG'}];
  for(const bad of ['{',{tools:[{name:'a',description:8}]},{tools:[{name:'a',inputSchema:[]}]},
    {tools:[{name:'a',description:' '.repeat(16385)}]},' '.repeat(1024*1024+1)]){
    withCatalog(bad,path=>expect(path,2,findings));
  }
  expect(undefined,2,findings);
});
