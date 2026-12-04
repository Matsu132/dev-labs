import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = path => fileURLToPath(new URL(path, import.meta.url));
const node = (...args) => spawnSync(process.execPath,args,{encoding:'utf8'});
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('module-relative assets are independent of the caller working directory',()=>{
 const dir=mkdtempSync(join(tmpdir(),'asset-example-'));
 try {
  for (const name of ['one','two']) {
   const cwd=join(dir,name);
   mkdirSync(cwd);
   const run=spawnSync(process.execPath,[file('fixture/read-label.mjs')],{cwd,encoding:'utf8'});
   assert.equal(run.status,0,run.stderr);
   assert.equal(run.stdout.trim(),'synthetic label');
  }
 } finally { rmSync(dir,{recursive:true,force:true}); }
});
