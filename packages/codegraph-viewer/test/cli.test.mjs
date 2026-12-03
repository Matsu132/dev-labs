import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding:'utf8',timeout:5000});

function fixture(t, kind) {
  const dir = mkdtempSync(join(tmpdir(), 'codegraph-cli-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const a = kind === 'type-only' ? "import type {B} from './b'; export type A = {b?: B};" : "import './b';";
  const b = kind === 'type-only' ? "import type {A} from './a'; export type B = {a?: A};" : (kind === 'runtime' ? "import './a';" : 'export {};');
  writeFileSync(join(dir, 'a.ts'), a);
  writeFileSync(join(dir, 'b.ts'), b);
  return dir;
}

test('runtime cycles only fail when requested and still write a report', t => {
  const dir=fixture(t, 'runtime');
  const legacy=join(dir,'legacy.json');
  const flagged=join(dir,'flagged.json');
  const result=run(dir,legacy);
  assert.equal(result.status,0,result.stderr);
  const failed=run('--fail-on-cycle',dir,flagged);
  assert.equal(failed.status,2,failed.stderr);
  assert.match(failed.stderr,/Runtime dependency cycle groups: 1/);
  const graph=JSON.parse(readFileSync(flagged,'utf8'));
  assert.equal(graph.cycles.length,1);
  assert.deepEqual(graph,JSON.parse(readFileSync(legacy,'utf8')));
});

test('type-only cycles and acyclic graphs do not fail the optional check', t => {
  for (const kind of ['type-only','acyclic']) {
    const dir=fixture(t,kind), output=join(dir,'graph.json');
    const res=run(dir,output,'--fail-on-cycle');
    assert.equal(res.status,0,res.stderr);
    assert.deepEqual(JSON.parse(readFileSync(output,'utf8')).cycles,[]);
  }
});

test('an existing report is never overwritten and remains an operational error', t => {
  const dir=fixture(t,'runtime'), output=join(dir,'existing.json');
  writeFileSync(output,'keep this');
  const res=run('--fail-on-cycle',dir,output);
  assert.equal(res.status,1,res.stderr);
  assert.equal(readFileSync(output,'utf8'),'keep this');
});
