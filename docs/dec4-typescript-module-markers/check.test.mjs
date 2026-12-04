import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = path => fileURLToPath(new URL(path, import.meta.url));
const node = (...args) => spawnSync(process.execPath,args,{encoding:'utf8'});
test('type determines .js while .mjs and .cjs override it',()=>{
 for (const [name, expected] of [['esm/auto.js','undefined'],['cjs/auto.js','function'],['esm/forced.cjs','function'],['cjs/forced.mjs','undefined']]) {
   const run=node(file('fixture/'+name));
   assert.equal(run.status,0,run.stderr);
   assert.equal(run.stdout.trim(),expected);
 }
});
