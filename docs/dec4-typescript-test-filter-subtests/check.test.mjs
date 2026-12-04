import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('filter chooses parent and excludes one child',()=>{
 const path=fileURLToPath(new URL('case.mjs',import.meta.url));
 const r=spawnSync(process.execPath,['--test','--test-name-pattern=^palette$','--test-skip-pattern=^blue$',path],{encoding:'utf8',env:{}});
 assert.equal(r.status,0,r.stderr);
 assert.match(r.stdout,/GREEN_CASE_RAN/);
 assert.doesNotMatch(r.stdout,/BLUE_CASE_RAN/);
});
