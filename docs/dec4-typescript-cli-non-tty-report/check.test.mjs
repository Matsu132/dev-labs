import assert from 'node:assert/strict';
import {test} from 'node:test';
import {formatDiagnostic} from './fixture/report.mjs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("cli-non-tty-report",async()=>{
 assert.equal(formatDiagnostic('label',false),'label');
assert.equal(formatDiagnostic('label',true),'\u001b[1mlabel\u001b[0m');
const path=fileURLToPath(new URL('fixture/report.mjs',import.meta.url));
const r=spawnSync(process.execPath,[path],{encoding:'utf8'});
assert.equal(r.status,0,r.stderr);
assert.deepEqual(JSON.parse(r.stdout),{ok:true});
assert.equal(r.stderr.trim(),'synthetic row checked');
assert.doesNotMatch(r.stdout,/\u001b/);
});
