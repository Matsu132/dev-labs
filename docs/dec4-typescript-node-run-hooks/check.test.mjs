import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("node-run-hooks",async()=>{
 const cwd=fileURLToPath(new URL('fixture/',import.meta.url));
const r=spawnSync(process.execPath,['--run','verify'],{cwd,encoding:'utf8'});
assert.equal(r.status,0,r.stderr);
assert.equal(r.stdout.trim(),'middle');
});
