import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=variant=>fileURLToPath(new URL('fixtures/'+variant+'/status-label-demo/',import.meta.url));
function check(variant,status){
  const result=spawnSync(process.execPath,['packages/agent-skill-portability/index.mjs',fixture(variant)],
    {cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.status,status,result.stderr||result.stdout);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout);
}
test('read-only checker compares a common skill, one optional field, and the inert helper',()=>{
  assert.deepEqual(check('common',0),{classification:'portable',findings:[]});
  const optional=check('optional-field',1);
  assert.equal(optional.classification,'host-specific');
  assert.deepEqual(optional.findings.map(f=>[f.code,f.classification]),[['HOST_EXTENSION','host-specific']]);
  const helper=check('optional-and-helper',1);
  assert.equal(helper.classification,'host-specific');
  assert.deepEqual(helper.findings.map(f=>[f.code,f.classification]),[
    ['HOST_EXTENSION','host-specific'],['SCRIPT_RUNTIME_UNKNOWN','unknown'],
  ]);
});
test('the snapshots keep the same task body while adding one documented signal at a time',()=>{
  const content=variant=>readFileSync(fixture(variant)+'SKILL.md','utf8');
  const common=content('common'),optional=content('optional-field');
  assert.equal(optional.replace('allowed-tools: Read\n',''),common);
  assert.equal(content('optional-and-helper'),optional);
});
