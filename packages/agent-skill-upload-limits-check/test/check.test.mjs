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
  const dir = mkdtempSync(join(tmpdir(), 'skill-upload-limits-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
const input = () => JSON.parse(readFileSync(example));
test('exact documented limits are distinct from values under the budget', (t) => {
  const result = custom(t, { ...input(), fileCount: 500, fileBytes: Array(500).fill(25000000) });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  const report = JSON.parse(result.stdout);
  assert.equal(report.status.fileCount, 'at-limit');
  assert.equal(report.status.zipBytes, 'at-limit');
  assert.equal(report.status.fileBytes.length, 500);
  assert.ok(report.status.fileBytes.every((status) => status === 'at-limit'));
  assert.deepEqual(JSON.parse(run(example).stdout).status.fileBytes, ['at-limit', 'under-limit']);
});
test('all three limit checks are independent with sparse measurements', (t) => {
  const sizes = Array(501).fill(0);
  sizes[0] = 25000001;
  sizes[2] = null;
  const result = custom(t, { ...input(), fileCount: 501, zipBytes: 50000001, fileBytes: sizes });
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'over-limit', field: 'fileCount' },
    { code: 'over-limit', field: 'zipBytes' },
    { code: 'over-limit', field: 'fileBytes', index: 0 },
    { code: 'unrecorded', field: 'fileBytes', index: 2 },
  ]);
});
test('unrecorded dimensions are not treated as zero and count mismatch is separate', (t) => {
  const { schemaVersion, profile } = input();
  const empty = custom(t, { schemaVersion, profile });
  assert.equal(empty.status, 1);
  assert.deepEqual(JSON.parse(empty.stdout).status, {
    fileCount: 'unrecorded', zipBytes: 'unrecorded', fileBytes: 'unrecorded',
  });
  const result = custom(t, { ...input(), fileCount: 3 });
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings, [{ code: 'file-count-mismatch', field: 'fileBytes' }]);
});
test('refuses ambiguous units, unsupported profiles, invalid count and raw file fields', (t) => {
  for (const data of [ { ...input(), profile: 'unknown' }, { ...input(), zipBytes: '50 MB' },
    { ...input(), fileCount: -1 }, { ...input(), fileBytes: Array(1025).fill(0) },
    { ...input(), fileBytes: [{ name: 'synthetic.txt', bytes: 1 }] }]) {
    const result = custom(t, data);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
