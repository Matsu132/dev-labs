import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
test("public-type-resolution-trace",async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  const library=join(dir,'node_modules/example-typed-package');
mkdirSync(join(dir,'node_modules'));
cpSync(join(dir,'library'),library,{recursive:true});
const observed=()=>{
 const r=run(['--module','NodeNext','--noEmit','--traceResolution','consumer.mts']);
 const successful=r.stdout.split('\n').find(line=>line.includes("Module name 'example-typed-package' was successfully resolved to"));
 if(r.status===0&&successful?.includes('/explicit.d.mts')) return 'EXPLICIT_DECLARATION';
 if(r.status===0&&successful?.includes('/fallback.d.mts')) return 'DEFAULT_DECLARATION';
 if(r.status>0&&/Cannot find module 'example-typed-package'/.test(r.stdout)) return 'UNRESOLVED';
 return 'OTHER';
};
assert.equal(observed(),'EXPLICIT_DECLARATION');
const path=join(library,'package.json');
const pkg=JSON.parse(readFileSync(path,'utf8'));
delete pkg.exports['.'].types;
writeFileSync(path,JSON.stringify(pkg));
assert.equal(observed(),'DEFAULT_DECLARATION');
pkg.exports['.'].default='./missing.mjs';
writeFileSync(path,JSON.stringify(pkg));
assert.equal(observed(),'UNRESOLVED');
 } finally {rmSync(dir,{recursive:true,force:true});}
});
