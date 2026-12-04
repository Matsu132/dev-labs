import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test("trace-warning-origin",()=>{
 const file=fileURLToPath(new URL('fixture/warning.mjs',import.meta.url));
for(const detailed of [false,true]) {
 const r=spawnSync(process.execPath,[...(detailed?['--trace-warnings']:[]),file],{encoding:'utf8',env:{}});
 assert.equal(r.status,0,r.stderr);
 assert.equal(r.stdout,'');
 assert.match(r.stderr,/\[EXAMPLE_LABEL\] Warning: The fictional label is old/);
 assert.equal(r.stderr.includes('at warnAboutSample'),detailed);
}
});
