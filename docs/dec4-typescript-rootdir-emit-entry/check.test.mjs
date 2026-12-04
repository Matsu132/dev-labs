import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("rootdir-emit-entry",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  const flags=['--declaration','--module','NodeNext','src/cli/index.mts'];
expectOk(run([...flags,'--rootDir','src','--outDir','compact']));
expectOk(run([...flags,'--rootDir','.','--outDir','wide']));
assert.ok(existsSync(join(dir,'compact/cli/index.mjs')));
assert.ok(existsSync(join(dir,'compact/cli/index.d.mts')));
assert.ok(!existsSync(join(dir,'wide/cli/index.mjs')));
assert.ok(existsSync(join(dir,'wide/src/cli/index.mjs')));
assert.ok(existsSync(join(dir,'wide/src/cli/index.d.mts')));
 } finally {rmSync(dir,{recursive:true,force:true});}
});
