import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const cli='packages/mcp-stdio-transcript-check/src/cli.mjs';
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
function check(name,status,expected){
  const result=spawnSync(process.execPath,[cli,fixture(name)],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,status,result.stderr||result.stdout);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/Example counter/);
  assert.deepEqual(JSON.parse(result.stdout),{findings:expected});
}
test('stdout contains only the response or triggers a framing finding; stderr is not parsed',()=>{
  check('response-only',0,[]);
  check('mixed-stdout',1,[{code:'INVALID_JSON',row:1}]);
  check('separate-stderr',0,[]);
});
test('all examples have identical messages; only the same memo moves to stderr',()=>{
  const base=read('response-only'),mixed=read('mixed-stdout'),separate=read('separate-stderr');
  assert.deepEqual([mixed[0],mixed[2]],base);
  assert.deepEqual([separate[0],separate[2]],base);
  assert.deepEqual(separate[1],{...mixed[1],stream:'stderr'});
  assert.equal(readFileSync(new URL('example-side-log.txt',import.meta.url),'utf8').trimEnd(),mixed[1].line);
});
