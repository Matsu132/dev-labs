import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("exitcode-output",async()=>{
 const path=fileURLToPath(new URL('case.mjs',import.meta.url));
for (const [arg,expected] of [['yes',0],['no',1]]) {
 const r=spawnSync(process.execPath,[path,arg],{encoding:'utf8'});
 assert.equal(r.status,expected);
 assert.deepEqual(JSON.parse(r.stdout),{ok:expected===0});
 assert.equal(r.stderr.trim(),expected===0?'':'The synthetic label was not accepted.');
}
});
