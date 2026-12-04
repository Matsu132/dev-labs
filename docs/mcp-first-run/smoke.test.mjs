import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=name=>'docs/mcp-first-run/'+name+'.json';
const catalog=fixture('catalog');
const tool='label_preview';
const lint=['packages/mcp-catalog-lint/dist/cli.js','--format','json',catalog];
const call=name=>['packages/mcp-tool-call-check/cli.mjs',catalog,fixture(name)];
const result=name=>['packages/mcp-result-contract-check/dist/src/cli.js',
  '--expect-outcome','success','--from-catalog',catalog,tool,fixture(name)];
const data=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'));

function check(args,status,codes){
  const run=spawnSync(process.execPath,args,{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(run.error);
  assert.equal(run.status,status,run.stderr||run.stdout);
  assert.equal(run.stderr,'');
  assert.deepEqual(JSON.parse(run.stdout).findings.map(f=>f.code),codes);
}

test('the real CLIs accept declaration, call and result from the same fixture set',()=>{
  assert.equal(data('catalog').tools[0].name,tool);
  assert.equal(data('calls-valid')[0].name,tool);
  check(lint,0,[]);
  check(call('calls-valid'),0,[]);
  check(result('result-valid'),0,[]);
});

test('a wrong argument fails only the input check',()=>{
  const before=data('calls-valid'),after=data('calls-bad-argument');
  assert.deepEqual(after,[{...before[0],arguments:{...before[0].arguments,label:10}}]);
  check(lint,0,[]);
  check(call('calls-bad-argument'),1,['ARGUMENT_TYPE']);
  check(result('result-valid'),0,[]);
});

test('a wrong result with matching fallback fails only the output check',()=>{
  const before=data('result-valid'),after=data('result-bad-value');
  assert.deepEqual(after,{...before,structuredContent:{ok:'true'},
    content:[{...before.content[0],text:'{"ok":"true"}'}]});
  check(lint,0,[]);
  check(call('calls-valid'),0,[]);
  check(result('result-bad-value'),1,['SCHEMA_type']);
});
