import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = path => fileURLToPath(new URL(path, import.meta.url));
const node = (...args) => spawnSync(process.execPath,args,{encoding:'utf8'});
test('an explicit source map changes the first stack frame coordinates',()=>{
 for (const [args, expected] of [[['--no-enable-source-maps'],/\/dist\/demo\.mjs:1:7/],[['--enable-source-maps'],/\/start\.ts:3:1/]]) {
   const run=node(...args,file('fixture/dist/demo.mjs'));
   assert.equal(run.status,1);
   assert.match(run.stderr,/Error: synthetic marker/);
   const frame=run.stderr.split('\n').find(line=>line.startsWith('    at '));
   assert.match(frame,expected);
 }
});
