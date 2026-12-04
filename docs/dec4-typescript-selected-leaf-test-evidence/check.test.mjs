import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("selected-leaf-test-evidence",()=>{
 const fixture=fileURLToPath(new URL('fixture/sample.mjs',import.meta.url));
const execute=pattern=>spawnSync(process.execPath,['--test','--test-reporter=tap','--test-name-pattern='+pattern,fixture],{encoding:'utf8',env:{}});
const selected=execute('^expected synthetic leaf$');
const noMatch=execute('^other leaf$');
assert.equal(selected.status,0,selected.stderr);
assert.equal(noMatch.status,0,noMatch.stderr);
assert.match(selected.stdout,/^ok \d+ - expected synthetic leaf$/m);
assert.doesNotMatch(noMatch.stdout,/^ok \d+ - expected synthetic leaf$/m);
});
