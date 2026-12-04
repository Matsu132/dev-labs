import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("test-file-process-isolation",()=>{
 const list=['first','second'].map(name=>fileURLToPath(new URL('fixture/'+name+'.mjs',import.meta.url)));
const r=spawnSync(process.execPath,['--test','--test-isolation=process','--test-concurrency=1',...list],{encoding:'utf8',env:{}});
assert.equal(r.status,0,r.stderr);
assert.match(r.stdout,/MUTATION_OBSERVED/);
assert.match(r.stdout,/ORIGINAL_OBSERVED/);
});
