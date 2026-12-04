import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
test("ts-paths-no-rewrite",()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  expectOk(run(['-p','tsconfig.json']));
assert.match(readFileSync(join(dir,'out/main.mjs'),'utf8'),/from ['"]demo-alias['"]/);
assert.equal(existsSync(join(dir,'out/color.mjs')),true);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
