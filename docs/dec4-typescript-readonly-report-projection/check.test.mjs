import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("readonly-report-projection",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  expectOk(run(['--strict','--module','NodeNext','--outDir','out','good.mts']));
expectFail(run(['--strict','--noEmit','bad.mts']),/read-only|readonly/i);
const {presentation}=await import(pathToFileURL(join(dir,'out/good.mjs')).href);
const evidence=[{id:2,code:'B'},{id:1,code:'A'}];
assert.deepEqual(presentation(evidence),[{id:1,label:'Finding A'},{id:2,label:'Finding B'}]);
assert.deepEqual(evidence,[{id:2,code:'B'},{id:1,code:'A'}]);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
