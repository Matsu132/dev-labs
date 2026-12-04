import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("dual-consumer-declarations",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  const library=join(dir,'node_modules/example-typed-package');
mkdirSync(join(dir,'node_modules'));
cpSync(join(dir,'library'),library,{recursive:true});
const flags=['--module','NodeNext','--strict','--noEmit'];
expectOk(run([...flags,'consumer.mts','consumer.cts']));
const manifest=JSON.parse(readFileSync(join(library,'package.json'),'utf8'));
manifest.exports['.'].import.types='./entry.d.cts';
writeFileSync(join(library,'package.json'),JSON.stringify(manifest));
expectOk(run([...flags,'consumer.cts']));
expectFail(run([...flags,'consumer.mts']),/esm/);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
