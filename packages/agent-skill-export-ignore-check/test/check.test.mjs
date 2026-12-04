import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = fileURLToPath(new URL('../fixtures/sample.json', import.meta.url));
function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}
function custom(t, data) {
  const dir = mkdtempSync(join(tmpdir(), 'skill-export-ignore-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
test('sorted matching by required order distinguishes the four states', () => {
  const result = run(example);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), {
    schemaVersion: 1, statuses:['unset', 'set', 'unspecified', 'unrecorded'],
    findings: [{code:'required-path-export-ignore-set',requiredIndex:1},
      {code:'required-path-evaluation-unrecorded',requiredIndex:3}],
  });
  assert.doesNotMatch(result.stdout, /sample|SKILL|notes|details|picture/u);
});
test('evaluation matches exact case-sensitive keys and does not interpret directory ancestry', (t) => {
  const result = custom(t, { schemaVersion:1, requiredPaths:['skill/Details.txt','skill/details.txt'],
    evaluations:[{path:'skill',state:'set'},{path:'skill/details.txt',state:'unset'}] });
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).statuses, ['unrecorded','unset']);
});
test('unset and explicitly unspecified are clean snapshots but remain distinct', (t) => {
  const result = custom(t, {schemaVersion:1,requiredPaths:['a.txt','b.txt'],
    evaluations:[{path:'a.txt',state:'unset'},{path:'b.txt',state:'unspecified'}]});
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout).statuses, ['unset','unspecified']);
  assert.deepEqual(JSON.parse(result.stdout).findings, []);
});
test('unknown evaluated signals, duplicate keys, and out-of-profile input fail closed', (t) => {
  const fixture = JSON.parse(readFileSync(example));
  for (const result of [run(), custom(t, Buffer.alloc(128 * 1024 + 1, 32)),
    custom(t, {...fixture, requiredPaths:['a.txt','a.txt']}),
    custom(t, {...fixture, evaluations:[fixture.evaluations[0],fixture.evaluations[0]]}),
    custom(t, {...fixture, evaluations:[{path:'a.txt',state:'other'}]}),
    custom(t, {...fixture, requiredPaths:['sample//notes.txt']}),
  ]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
