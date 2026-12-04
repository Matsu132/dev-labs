import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = path => fileURLToPath(new URL(path, import.meta.url));
const node = (...args) => spawnSync(process.execPath,args,{encoding:'utf8'});
test('self-reference sees exports, while relative import sees the local file',()=>{
 const run=node(file('fixture/consumer.js'));
 assert.equal(run.status,0,run.stderr);
 assert.deepEqual(run.stdout.trim().split('\n'),['["green",2,"local only"]','ERR_PACKAGE_PATH_NOT_EXPORTED']);
});
