import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
test("isolated-declaration-signatures",()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  expectOk(run(['--strict','--declaration','--emitDeclarationOnly','--isolatedDeclarations','--outDir','good-out','good.ts']));
assert.match(readFileSync(join(dir,'good-out/good.d.ts'),'utf8'),/function label\(\): string/);
expectFail(run(['--strict','--declaration','--emitDeclarationOnly','--isolatedDeclarations','--outDir','bad-out','bad.ts']),/explicit return type|isolatedDeclarations/i);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
