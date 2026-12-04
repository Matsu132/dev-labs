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
  const dir = mkdtempSync(join(tmpdir(), 'webmcp-metadata-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
test('saved clean fixture classifies description sources and repeated control names', () => {
  const result = run(example);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.sources, { explicit: 1, label: 1, aria: 1, missing: 0 });
  assert.deepEqual(report.findings, []);
  assert.equal(report.groupCount, 1);
  assert.doesNotMatch(result.stdout, /color|paper|sample/i);
});
test('redacted actionable findings distinguish names, labels, and groups', (t) => {
  const data = JSON.parse(readFileSync(example));
  delete data.forms[0].tooldescription;
  data.forms[0].controls.push({ name: ' ' });
  data.forms[0].groups.push({ name: 'unlisted' }, { name: 'color', label: 'label' });
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'missing-tool-description', formIndex: 0 },
    { code: 'missing-control-name', formIndex: 0, controlIndex: 3 },
    { code: 'missing-control-description', formIndex: 0, controlIndex: 3 },
    { code: 'group-without-matching-control', formIndex: 0, groupIndex: 1 },
    { code: 'missing-group-label', formIndex: 0, groupIndex: 1 },
    { code: 'duplicate-group-name', formIndex: 0, groupIndex: 2 },
  ]);
  assert.doesNotMatch(result.stdout, /unlisted/);
});
test('local misuse and unrecognized input fields fail without echoing input', (t) => {
  const data = JSON.parse(readFileSync(example));
  data.forms[0].controls[0].value = 'synthetic-secret';
  for (const result of [run(), run('-'), run(example, example), custom(t, data)]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
test('rejects byte, structure, and UTF-8 limits', (t) => {
  for (const data of [
    Buffer.alloc(128 * 1024 + 1, 32), Buffer.from([255]),
    { schemaVersion: 2, forms: [] },
    { schemaVersion: 1, forms: Array(33).fill({ controls: [], groups: [] }) },
  ]) assert.equal(custom(t, data).status, 2);
});
