import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const fixture = name => fileURLToPath(new URL('../examples/' + name + '.json', import.meta.url));
function run(...args) {
  const p = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 5000 });
  assert.equal(p.stderr, '');
  assert.doesNotMatch(p.stdout, /private-name|18446744|fixture\.json/u);
  return { status: p.status, ...JSON.parse(p.stdout) };
}
function save(t, value) {
  const d = mkdtempSync(join(tmpdir(), 'otlp-explicit-'));
  t.after(() => rmSync(d, { force: true, recursive: true }));
  const p = join(d, 'private-name-fixture.json');
  writeFileSync(p, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
  return p;
}

test('accepts uint64 exact strings and distinguishes empty bounds, zero count and count only', () => {
  assert.deepEqual(run(fixture('valid')), { status: 0, points: 5, explicit: 3, countOnly: 2, findings: [] });
});

test('reports stable ordinal codes for wrong width, order, counts and zero sum', () => {
  const r = run(fixture('invalid'));
  assert.equal(r.status, 1);
  assert.deepEqual(r.findings, [
    { code: 'BOUNDS_NOT_ASCENDING', point: 1, item: 2 },
    { code: 'BUCKET_TOTAL_MISMATCH', point: 1 },
    { code: 'BUCKET_LENGTH_MISMATCH', point: 2 },
    { code: 'INVALID_COUNT', point: 3 },
    { code: 'INVALID_BUCKET_COUNT', point: 3, item: 1 },
    { code: 'INVALID_BUCKET_COUNT', point: 3, item: 2 },
    { code: 'NONZERO_SUM_WITH_ZERO_COUNT', point: 4 },
  ]);
});

test('disallows unsafe numbers, overlarge decimal strings and non-finite bounds', t => {
  const r = run(save(t, '{"points":[{"count":9007199254740992,"explicitBounds":[1e999],"bucketCounts":["18446744073709551616","0"]}]}'));
  assert.deepEqual(r.findings, [
    { code: 'INVALID_COUNT', point: 1 },
    { code: 'INVALID_BOUND', point: 1, item: 1 },
    { code: 'INVALID_BUCKET_COUNT', point: 1, item: 1 },
  ]);
});

test('empty input inventory is separate from invalid or oversized input', t => {
  assert.deepEqual(run(save(t, { points: [] })), { status: 0, points: 0, explicit: 0, countOnly: 0, findings: [] });
  assert.deepEqual(run(save(t, '{')), { status: 2, findings: [{ code: 'INVALID_JSON' }] });
  assert.deepEqual(run(save(t, Buffer.alloc(256 * 1024 + 1))), { status: 2, findings: [{ code: 'INPUT_TOO_LARGE' }] });
  assert.deepEqual(run(save(t, { points: Array(257).fill({ count: 0 }) })), { status: 2, findings: [{ code: 'INVALID_FIXTURE' }] });
  assert.deepEqual(run('missing-private-name'), { status: 2, findings: [{ code: 'INPUT_UNREADABLE' }] });
});
