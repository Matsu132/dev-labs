import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
function check(cli,...args){
  const result=spawnSync(process.execPath,[cli,...args],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,0,result.stderr||result.stdout);
  assert.equal(result.stderr,'');
  assert.deepEqual(JSON.parse(result.stdout),{findings:[]});
}
test('both the progress-only trace and the completed trace have valid progress',()=>{
  const only=read('progress-only'),completed=read('with-completion');
  assert.equal(only.at(-1).progress,only.at(-1).total);
  assert.equal(only.some(row=>row.type==='complete'),false);
  assert.deepEqual(completed,[...only,{type:'complete',id:only[0].id}]);
  for(const name of ['progress-only','with-completion'])
    check('packages/mcp-progress-contract-check/index.mjs',fixture(name));
});
test('the separately stored success response belongs to the fixture and has the expected output shape',()=>{
  const response=read('success-response'),completed=read('with-completion');
  assert.equal(response.id,completed[0].id);
  assert.equal(response.id,completed.at(-1).id);
  assert.equal(response.result.resultType,'complete');
  check('packages/mcp-result-contract-check/dist/src/cli.js','--jsonrpc-result',
    '--expect-outcome','success',fixture('output-schema'),fixture('success-response'));
});
