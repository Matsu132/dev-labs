import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("syntax-only-check",()=>{
 const check = name => spawnSync(process.execPath,['--check',fileURLToPath(new URL('fixture/'+name,import.meta.url))],{encoding:'utf8'});
const valid=check('valid.mjs');
assert.equal(valid.status,0,valid.stderr);
assert.equal(valid.stdout,'');
const invalid=check('invalid.mjs');
assert.equal(invalid.status,1);
assert.match(invalid.stderr,/SyntaxError/);
});
