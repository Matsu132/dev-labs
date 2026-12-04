import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const run=name=>spawnSync(process.execPath,[fileURLToPath(new URL('fixture/'+name,import.meta.url))],{encoding:'utf8'});
test("private-package-import",()=>{
 const ok=run('p/inside.mjs'); assert.equal(ok.status,0,ok.stderr); assert.equal(ok.stdout.trim(),'green');
const no=run('outside.mjs'); assert.equal(no.status,1); assert.match(no.stderr,/ERR_PACKAGE_IMPORT_NOT_DEFINED/);
});
