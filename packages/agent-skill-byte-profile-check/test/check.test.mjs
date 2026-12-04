import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}
function custom(t, data) {
  const dir = mkdtempSync(join(tmpdir(), 'skill-byte-profile-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'SKILL.md');
  writeFileSync(path, data);
  return run(path);
}
test('LF, CRLF, and no separators are distinguished and accepted', (t) => {
  for (const [data, newline, counts] of [
    ['合成\nsample\n', 'lf', { lf: 2, crlf: 0, cr: 0 }],
    ['sample\r\nnext\r\n', 'crlf', { lf: 0, crlf: 2, cr: 0 }],
    ['sample', 'none', { lf: 0, crlf: 0, cr: 0 }],
  ]) {
    const result = custom(t, data);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.deepEqual(JSON.parse(result.stdout),
      { schemaVersion: 1, bytes: Buffer.byteLength(data), utf8: true, utf8Bom: false, newline, counts, findings: [] });
    assert.doesNotMatch(result.stdout, /sample|合成|SKILL\.md/u);
  }
});
test('mixed styles and lone CR are independently described', (t) => {
  const mixed = custom(t, 'one\r\ntwo\nthree\r');
  assert.equal(mixed.status, 1);
  const report = JSON.parse(mixed.stdout);
  assert.equal(report.newline, 'mixed');
  assert.deepEqual(report.counts, { lf: 1, crlf: 1, cr: 1 });
  assert.deepEqual(report.findings, ['mixed-newlines', 'lone-cr']);
  const lone = custom(t, 'one\rtwo\r');
  assert.equal(lone.status, 1);
  assert.equal(JSON.parse(lone.stdout).newline, 'cr');
  assert.deepEqual(JSON.parse(lone.stdout).findings, ['lone-cr']);
});
test('leading UTF-8 BOM is informational and invalid UTF-8 remains distinct', (t) => {
  const marked = custom(t, '\ufeffone\r\n');
  assert.equal(marked.status, 0);
  assert.equal(JSON.parse(marked.stdout).utf8Bom, true);
  const internal = custom(t, 'one\ufeff');
  assert.equal(internal.status, 0);
  assert.equal(JSON.parse(internal.stdout).utf8Bom, false);
  const invalid = custom(t, Buffer.from([0x61, 0xff, 0x0a]));
  assert.equal(invalid.status, 1);
  assert.equal(JSON.parse(invalid.stdout).utf8, false);
  assert.deepEqual(JSON.parse(invalid.stdout).findings, ['invalid-utf8']);
});
test('reports invalid input without any path or contents', (t) => {
  for (const result of [run(), run('-'), custom(t, Buffer.alloc(128 * 1024 + 1, 32))]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-file-input\n');
  }
});
