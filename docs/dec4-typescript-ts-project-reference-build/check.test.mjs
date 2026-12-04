import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
test("ts-project-reference-build",()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  assert.equal(existsSync(join(dir,'library/dist/index.d.mts')),false);
expectOk(run(['-b','tsconfig.json']));
assert.match(readFileSync(join(dir,'library/dist/index.d.mts'),'utf8'),/label.*green/);
const app=spawnSync(process.execPath,[join(dir,'app/dist/main.mjs')],{encoding:'utf8'});
assert.equal(app.status,0,app.stderr);
assert.equal(app.stdout.trim(),'green');
 } finally {rmSync(dir,{recursive:true,force:true});}
});
