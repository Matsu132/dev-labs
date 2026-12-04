import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
test("declaration-map-output",()=>{
 const dir=mkdtempSync(join(tmpdir(),'ts-example-'));
 try {
  cpSync(fileURLToPath(new URL('fixture',import.meta.url)),dir,{recursive:true});
  const run=args=>spawnSync(process.env.TSC||'tsc',[...args,'--pretty','false'],{cwd:dir,encoding:'utf8'});
  const expectOk=r=>assert.equal(r.status,0,r.error?.message||r.stdout||r.stderr);
  const expectFail=(r,pattern)=>{assert.ok(r.status>0,r.error?.message||r.stdout||r.stderr);assert.match(r.stdout+'\n'+r.stderr,pattern);};
  expectOk(run(['--declaration','--emitDeclarationOnly','--declarationMap','--outDir','out','source.ts']));
const declaration=readFileSync(join(dir,'out/source.d.ts'),'utf8');
const map=JSON.parse(readFileSync(join(dir,'out/source.d.ts.map'),'utf8'));
assert.match(declaration,/sourceMappingURL=source\.d\.ts\.map/);
assert.equal(map.file,'source.d.ts');
assert.deepEqual(map.sources,['../source.ts']);
assert.equal(existsSync(join(dir,'out/source.js.map')),false);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
