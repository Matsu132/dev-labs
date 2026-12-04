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
  const dir = mkdtempSync(join(tmpdir(), 'skill-disclosure-size-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
test('separates exact, under-budget and zero counts per section', () => {
  const result = run(example);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  const report = JSON.parse(result.stdout);
  assert.equal(report.body.utf8Bytes.status, 'at');
  assert.equal(report.body.lines.status, 'under');
  assert.equal(report.references[0].lines.status, 'at');
  assert.deepEqual(report.references[1].utf8Bytes, { budget: 0, measured: 0, status: 'at' });
  assert.deepEqual(report.findings, []);
});
test('isolates over-budget dimensions and missing measurements', (t) => {
  const data = JSON.parse(readFileSync(example));
  data.body.measurement.utf8Bytes++;
  delete data.body.measurement.lines;
  delete data.references[1].measurement;
  const result = custom(t, data);
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.findings, [
    { section: 'body', field: 'utf8Bytes', code: 'over-budget' },
    { section: 'body', field: 'lines', code: 'measurement-unrecorded' },
    { section: 'reference', referenceIndex: 1, field: 'utf8Bytes', code: 'measurement-unrecorded' },
    { section: 'reference', referenceIndex: 1, field: 'lines', code: 'measurement-unrecorded' },
  ]);
  assert.deepEqual(report.body.lines, { budget: 10, status: 'unrecorded' });
});
test('fails closed on malformed budgets, counters and raw body data', (t) => {
  const data = JSON.parse(readFileSync(example));
  for (const body of [
    { ...data.body, text: 'synthetic-example' },
    { budget: { utf8Bytes: 2 } },
    { ...data.body, measurement: { lines: -1 } },
    { ...data.body, measurement: { lines: 9007199254740992 } },
    { ...data.body, measurement: { lines: null } },
  ]) {
    const result = custom(t, { ...data, body });
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
test('requires one supported bounded fixture, rejecting oversized and malformed UTF-8', (t) => {
  const data = JSON.parse(readFileSync(example));
  for (const result of [run(), custom(t, { ...data, references: Array(257).fill(data.body) }),
    custom(t, Buffer.alloc(128 * 1024 + 1, 32)), custom(t, Buffer.from([0xff]))]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
