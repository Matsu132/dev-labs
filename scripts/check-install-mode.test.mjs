import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('./check-install-mode.mjs',import.meta.url));
const manifest={workspaces:['packages/sample-workspace']};
const workspace={packagePath:'packages/sample-workspace',mode:'workspace',cwd:'.'};
const standalone={packagePath:'packages/sample-standalone',mode:'standalone',cwd:'packages/sample-standalone'};

function run(root,steps) {
 const temp=mkdtempSync(join(tmpdir(),'dev-labs-install-docs-'));
 try {
  const inputs=['manifest.json','procedures.json'].map(x=>join(temp,x));
  writeFileSync(inputs[0],JSON.stringify(root));
  writeFileSync(inputs[1],JSON.stringify(steps));
  const out=spawnSync(process.execPath,[cli,...inputs],{encoding:'utf8'});
  assert.equal(out.stderr,'');
  return {status:out.status,report:JSON.parse(out.stdout)};
 } finally {rmSync(temp,{recursive:true,force:true});}
}

test('registered workspace and unregistered standalone match mode and cwd',()=>{
 assert.deepEqual(run(manifest,[workspace,standalone]),{status:0,report:{findings:[]}});
});
test('unregistered workspace and wrong standalone cwd have distinct indexed diagnoses',()=>{
 const wrongMode={...standalone,mode:'workspace',cwd:'.'};
 const wrongCwd={...standalone,cwd:'packages/sample-workspace'};
 assert.deepEqual(run(manifest,[workspace,wrongMode,wrongCwd]),{
  status:1,
  report:{findings:[
   {stepIndex:1,code:'MODE_MISMATCH'},
   {stepIndex:1,code:'START_DIRECTORY_MISMATCH'},
   {stepIndex:2,code:'START_DIRECTORY_MISMATCH'},
  ]},
 });
});
test('out-of-profile glob manifest or arbitrary path is not interpreted',()=>{
 for(const [root,steps] of [
  [{workspaces:['packages/*']},[workspace]],
  [manifest,[{...workspace,packagePath:'packages/../ignored'}]],
  [manifest,{mode:'workspace'}],
 ]) assert.deepEqual(run(root,steps),{status:2,report:{code:'INVALID_INPUT'}});
});
