import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
test("no-emit-on-error",()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  const flags=['--strict','--noEmitOnError','source.ts'];
expectFail(run([...flags,'--outDir','fresh']),/string/);
assert.equal(existsSync(join(dir,'fresh/source.js')),false);
const previous=join(dir,'stale/source.js');
writeFileSync(previous,'// earlier output\n');
expectFail(run([...flags,'--outDir','stale']),/string/);
assert.equal(readFileSync(previous,'utf8'),'// earlier output\n');
 } finally {rmSync(dir,{recursive:true,force:true});}
});
