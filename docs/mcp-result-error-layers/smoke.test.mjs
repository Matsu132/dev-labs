import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
function invoke(name,outcome){
  const result=spawnSync(process.execPath,['packages/mcp-result-contract-check/dist/src/cli.js',
    '--jsonrpc-result','--expect-outcome',outcome,fixture('success-schema'),fixture(name)],
  {cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  return result;
}
function findings(name,outcome,status){
  const result=invoke(name,outcome);
  assert.equal(result.status,status,result.stderr||result.stdout);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout).findings;
}
test('the alternatives represent the same synthetic request ID',()=>{
  const request=read('request');
  for(const name of ['success','tool-error','rpc-error'])assert.equal(read(name).id,request.id);
});
test('success and tool-level failure pass only as their corresponding expected outcome',()=>{
  assert.deepEqual(findings('success','success',0),[]);
  assert.deepEqual(findings('tool-error','tool-error',0),[]);
  assert.deepEqual(findings('tool-error','success',1),[{severity:'error',code:'UNEXPECTED_OUTCOME'}]);
});
test('the top-level RPC error is not a tool-level failure result',()=>{
  const result=invoke('rpc-error','tool-error');
  assert.equal(result.status,2);
  assert.equal(result.stdout,'');
  assert.equal(result.stderr,'RPC_ERROR_RESPONSE\n');
});
