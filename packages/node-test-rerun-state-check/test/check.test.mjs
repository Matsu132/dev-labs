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
  assert.doesNotMatch(p.stdout, /toy\.test|synthetic|unread-fixture|private-name/u);
  return { status: p.status, ...JSON.parse(p.stdout) };
}
function local(t, bytes) {
  const d = mkdtempSync(join(tmpdir(), 'rerun-inspect-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const name = join(d, 'unread-fixture.json');
  writeFileSync(name, bytes);
  return name;
}

test('keeps moved locations distinct and separates already passed from later attempt', () => {
  assert.deepEqual(run(fixture('state')), {
    status: 0, coverage: 'indeterminate', snapshots: 2,
    records: { previousPass: 1, latestFirstAttemptPass: 0, latestLaterAttemptPass: 1, historicalOnly: 1 },
    findings: [],
  });
});

test('distinguishes independently observed failures from unknown and conflicting evidence', t => {
  const a = run(fixture('state'), fixture('observations'));
  assert.equal(a.status, 1);
  assert.equal(a.coverage, 'indeterminate');
  assert.deepEqual(a.findings, [
    { code: 'OBSERVED_FAILURE', observation: 1 },
    { code: 'OUTCOME_INDETERMINATE', observation: 2 },
  ]);
  const conflicting = local(t, '[{"id":"synthetic/toy.test.js:19:2","outcome":"failed"}]');
  assert.deepEqual(run(fixture('state'), conflicting).findings, [
    { code: 'CONFLICTING_EVIDENCE', observation: 1 },
  ]);
});

test('empty state does not assert success; first attempt pass is not a previous pass', t => {
  const zero = run(local(t, '[]'));
  assert.equal(zero.coverage, 'indeterminate');
  assert.equal(zero.snapshots, 0);
  const first = run(local(t, '[{"toy.test.js:4:2":{"name":"private-name","passed_on_attempt":0}}]'));
  assert.equal(first.status, 0);
  assert.equal(first.records.latestFirstAttemptPass, 1);
  assert.equal(first.records.previousPass, 0);
});

test('missing, corrupt, overlarge, and structurally invalid inputs produce fixed codes', t => {
  assert.deepEqual(run().findings, [{ code: 'INVALID_USAGE' }]);
  assert.deepEqual(run('missing-unread-fixture').findings, [{ code: 'INPUT_UNREADABLE', input: 'state' }]);
  for (const [bytes, code] of [
    ['{broken', 'INVALID_JSON'],
    [Buffer.alloc(512 * 1024 + 1), 'INPUT_TOO_LARGE'],
    ['{}', 'INVALID_STATE'],
    ['[null]', 'INVALID_SNAPSHOT'],
    ['[{"toy.test.js:4:2":{"name":"private-name","passed_on_attempt":1}}]', 'INVALID_PASS_RECORD'],
  ]) {
    const r = run(local(t, bytes));
    assert.equal(r.status, 2);
    assert.equal(r.findings[0].code, code);
  }
});
