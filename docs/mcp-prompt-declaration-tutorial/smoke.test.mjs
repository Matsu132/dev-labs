import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
function check(name,status,findings){
  const result=spawnSync(process.execPath,['packages/mcp-prompt-get-check/index.mjs',fixture(name)],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,status,result.stderr||result.stdout);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/Weekend garden|Synthetic note/);
  assert.deepEqual(JSON.parse(result.stdout),{findings,outcomes:{complete:1,protocolError:0,inputRequired:0}});
}
test('the actual CLI distinguishes request arguments from response roles',()=>{
  check('valid',0,[]);
  check('missing-topic',1,[{code:'MISSING_REQUIRED_ARGUMENTS',index:0}]);
  check('wrong-role',1,[{code:'INVALID_ROLE',index:0,messageIndex:0}]);
});
test('each failing fixture changes just one intended field',()=>{
  const missing=read('valid'),role=read('valid');
  delete missing.exchanges[0].request.params.arguments.topic;
  role.exchanges[0].response.result.messages[0].role='viewer';
  assert.deepEqual(read('missing-topic'),missing);
  assert.deepEqual(read('wrong-role'),role);
});
