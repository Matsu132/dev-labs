import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("unknown-caught-values",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  expectOk(run(['--strict','--useUnknownInCatchVariables','--outDir','out','good.ts']));
expectFail(run(['--strict','--noEmit','--useUnknownInCatchVariables','bad.ts']),/unknown/i);
const {explanation}=await import(pathToFileURL(join(dir,'out/good.js')).href);
assert.equal(explanation(new Error('synthetic')),'synthetic');
assert.equal(explanation('synthetic non-error'),'Unknown cause');
 } finally {rmSync(dir,{recursive:true,force:true});}
});
