import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("single-source-diagnostic-enum",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  const flags=['--strict','--module','NodeNext'];
expectOk(run([...flags,'--outDir','out','known.mts']));
expectFail(run([...flags,'--noEmit','unknown.mts']),/UNKNOWN/);
expectFail(run([...flags,'--noEmit','future.mts']),/SKIPPED/);
const original=await import(pathToFileURL(join(dir,'out/codes.mjs')).href);
assert.deepEqual(original.schema,{type:'string',enum:['OK','MISSING']});
const src=join(dir,'codes.mts');
writeFileSync(src,readFileSync(src,'utf8').replace("'MISSING'","'MISSING','SKIPPED'"));
expectOk(run([...flags,'--outDir','out-next','future.mts']));
const next=await import(pathToFileURL(join(dir,'out-next/codes.mjs')).href);
assert.deepEqual(next.schema.enum,['OK','MISSING','SKIPPED']);
assert.ok(!next.schema.enum.includes('UNKNOWN'));
 } finally {rmSync(dir,{recursive:true,force:true});}
});
