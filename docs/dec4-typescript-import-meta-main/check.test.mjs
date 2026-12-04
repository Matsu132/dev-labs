import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("import-meta-main",()=>{
 const path=fileURLToPath(new URL('case.mjs',import.meta.url));
const direct=spawnSync(process.execPath,[path],{encoding:'utf8'});
assert.equal(direct.status,0,direct.stderr);
assert.equal(direct.stdout.trim(),'CLI: green');
const imported=spawnSync(process.execPath,['--input-type=module','--eval',
 'const {label}=await import('+JSON.stringify(new URL('case.mjs',import.meta.url).href)+'); console.log(label());'],{encoding:'utf8'});
assert.equal(imported.status,0,imported.stderr);
assert.equal(imported.stdout.trim(),'green');
});
