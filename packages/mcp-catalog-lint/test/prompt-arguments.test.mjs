import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';
import {lintCatalog} from '../dist/lint.js';

const mixed = {
  tools: [{name:'example',inputSchema:{type:'object'}}],
  resources: [{name:'example',uri:'fixture://resource'}],
  prompts: [
    {name:'one',arguments:[{name:'option',description:'Help text',required:true},{name:'Option',required:false}]},
    {name:'two',arguments:[{name:'option'}]},
    {name:'three',arguments:[]},
    {name:'four'},
  ],
};

test('mixed catalogs allow absent arguments and scope exact duplicate checking to each prompt', () => {
  assert.deepEqual(lintCatalog(mixed), []);
});

test('prompt argument findings use stable field positions, not declaration data', () => {
  const malformed = {prompts:[
    {name:'first',arguments:null},
    {name:'second',arguments:[
      null,
      {name:' ',description:12,required:'yes'},
      {name:'synthetic-private-argument'},
      {name:'synthetic-private-argument'},
    ]},
  ]};
  const findings = lintCatalog(malformed);
  assert.deepEqual(findings.map(({code,path}) => [code,path]),[
    ['PROMPT_ARGUMENTS_ARRAY','$.prompts[0].arguments'],
    ['PROMPT_ARGUMENT_ITEM','$.prompts[1].arguments[0]'],
    ['PROMPT_ARGUMENT_NAME','$.prompts[1].arguments[1].name'],
    ['PROMPT_ARGUMENT_DESCRIPTION','$.prompts[1].arguments[1].description'],
    ['PROMPT_ARGUMENT_REQUIRED','$.prompts[1].arguments[1].required'],
    ['DUPLICATE_PROMPT_ARGUMENT_NAME','$.prompts[1].arguments[3].name'],
  ]);
  assert.doesNotMatch(JSON.stringify(findings),/synthetic-private-argument/);
});

test('compiled CLI detects prompt argument findings in normalized and Inspector input', () => {
  const cli = fileURLToPath(new URL('../dist/cli.js',import.meta.url));
  const run = (input, ...args) => spawnSync(process.execPath,[cli,...args,'--format','json','-'],{
    input:JSON.stringify(input),encoding:'utf8',timeout:5000,
  });
  const good = run(mixed);
  assert.equal(good.status,0,good.stderr);
  assert.deepEqual(JSON.parse(good.stdout),{findings:[]});
  const catalog = {...mixed,prompts:[{name:'example',arguments:[{name:'arg'},{name:'arg'}]}]};
  const wanted = {findings:[{code:'DUPLICATE_PROMPT_ARGUMENT_NAME',path:'$.prompts[0].arguments[1].name',message:'Duplicate argument name within prompt'}]};
  for(const result of [run(catalog),run({result:catalog},'--input-format','inspector-json')]){
    assert.equal(result.status,1,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout),wanted);
    assert.equal(result.stderr,'');
  }
});
