import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const cli='packages/mcp-pagination-guard/bin/replay.mjs';
const fixture=fileURLToPath(new URL('recording.json',import.meta.url));

function run(status,...args){
  const out=spawnSync(process.execPath,[cli,...args,fixture],{cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(out.error);
  assert.equal(out.status,status,out.stderr);
  assert.equal(out.stderr,'');
  return JSON.parse(out.stdout);
}
test('empty intermediate page preserves the next cursor and does not hide B',()=>{
  const log=JSON.parse(readFileSync(fixture,'utf8'));
  assert.deepEqual(log.map(p=>p.items),[['A'],[],['B']]);
  assert.ok(log[1].nextCursor.length>0);
  assert.equal(log[2].requestCursor,log[1].nextCursor);
  assert.equal(Object.hasOwn(log[2],'nextCursor'),false);
  assert.deepEqual(run(0),{pages:3,items:2});
});
test('a page-budget stop is not a successful partial catalog',()=>{
  assert.deepEqual(run(1,'--max-pages','2','--diagnostics'),{code:'PAGE_LIMIT',pageIndex:2});
});
