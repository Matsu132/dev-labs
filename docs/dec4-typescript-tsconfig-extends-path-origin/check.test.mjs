import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("tsconfig-extends-path-origin",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  const list=(cfg)=>{
 const r=run(['-p',cfg,'--listFilesOnly']);
 expectOk(r);
 return r.stdout.replaceAll('\\','/');
};
const base=list('child/inherited.json');
const child=list('child/override.json');
assert.match(base,/base\/input\/base-only\.ts/);
assert.doesNotMatch(base,/child\/input\/child-only\.ts/);
assert.match(child,/child\/input\/child-only\.ts/);
assert.doesNotMatch(child,/base\/input\/base-only\.ts/);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
