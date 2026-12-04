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
  const dir = mkdtempSync(join(tmpdir(), 'skill-git-mode-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
test('eligible direct and interpreter files differ without executing anything', () => {
  const result = run(example);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), { schemaVersion: 1,
    statuses: ['required-mode-present', 'executable-mode-not-required', 'out-of-scope', 'out-of-scope'],
    findings: [] });
});
test('required mode absent and saved mode unavailable have separate findings', (t) => {
  const result = custom(t, { schemaVersion: 1, entries: [
    { launchMode: 'direct', gitMode: '100644' },
    { launchMode: 'direct' }, { launchMode: 'interpreter' },
  ] });
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), { schemaVersion: 1,
    statuses: ['required-mode-missing', 'unrecorded', 'unrecorded'], findings: [
      { code: 'required-mode-missing', entryIndex: 0 },
      { code: 'mode-unrecorded', entryIndex: 1 },
      { code: 'mode-unrecorded', entryIndex: 2 },
    ] });
});
test('known non-regular object modes stay out of scope', (t) => {
  const result = custom(t, { schemaVersion: 1, entries: ['120000','160000','040000','40000'].map(
    (gitMode) => ({ launchMode: 'direct', gitMode })) });
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout).statuses, Array(4).fill('out-of-scope'));
});
test('invalid mode types, launch modes, raw data and oversized manifests fail closed', (t) => {
  const invalid = [{ launchMode: 'direct', gitMode: 100755 },
    { launchMode: 'direct', gitMode: '100700' }, { launchMode: 'command' },
    { launchMode: 'direct', gitMode: '100755', path: 'synthetic.txt' }];
  for (const result of [run(), custom(t, { schemaVersion: 1, entries: Array(513).fill({ launchMode:'direct' }) }),
    custom(t, Buffer.alloc(128 * 1024 + 1, 32)),
    ...invalid.map((entry) => custom(t, { schemaVersion: 1, entries: [entry] }))]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
