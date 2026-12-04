import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = path => fileURLToPath(new URL(path, import.meta.url));
const node = (...args) => spawnSync(process.execPath,args,{encoding:'utf8'});
test('Node strips an explicit type import and keeps the runtime binding',()=>{
 const good=node(file('fixture/good.ts'));
 assert.equal(good.status,0,good.stderr);
 assert.equal(good.stdout.trim(),'green');
 const bad=node(file('fixture/bad.ts'));
 assert.equal(bad.status,1);
 assert.match(bad.stderr,/does not provide an export named 'Shade'/);
});
