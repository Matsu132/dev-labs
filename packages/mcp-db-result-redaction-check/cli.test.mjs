import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name + '.json', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
function writer(t) {
  const dir = mkdtempSync(join(tmpdir(), 'result redaction '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (name, input) => {
    const path = join(dir, name + '.json');
    writeFileSync(path, typeof input === 'string' || Buffer.isBuffer(input) ? input : JSON.stringify(input));
    return path;
  };
}

test('masked synthetic cells pass and column matching is case insensitive', () => {
  const result = run(fixture('policy'), fixture('clean'));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { rowCount: 2, findings: [] });
});

test('report omits cell values, policy markers, patterns and column labels', () => {
  const result = run(fixture('policy'), fixture('drift'));
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /sample[-_]|password|token|masked-synthetic|nested/i);
  assert.deepEqual(JSON.parse(result.stdout), { rowCount: 3, findings: [
    { code: 'SENSITIVE_COLUMN_PRESENT', columnIndex: 0 },
    { code: 'SENSITIVE_COLUMN_NOT_MASKED', columnIndex: 1, affectedRows: 2 },
    { code: 'UNKNOWN_SENSITIVE_COLUMN', columnIndex: 2 },
  ] });
});

test('overlapping contradictory rules fail without revealing their pattern or marker', (t) => {
  const write = writer(t);
  const policy = write('policy', { sensitivePatterns: ['sample*'], rules: [
    { pattern: 'sample*', treatment: 'absent' },
    { pattern: 'sample_id', treatment: 'masked', marker: 'SYNTHETIC' },
  ] });
  const table = write('result', { columns: ['sample_id'], rows: [['SYNTHETIC']] });
  const result = run(policy, table);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), { rowCount: 1, findings: [
    { code: 'CONFLICTING_POLICY_RULES', columnIndex: 0 },
  ] });
});

test('zero-row results still enforce absent and uncovered column policy', (t) => {
  const table = writer(t)('empty', { columns: ['mock_password', 'unknown_token', 'session_token'], rows: [] });
  const result = run(fixture('policy'), table);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), { rowCount: 0, findings: [
    { code: 'SENSITIVE_COLUMN_PRESENT', columnIndex: 0 },
    { code: 'UNKNOWN_SENSITIVE_COLUMN', columnIndex: 1 },
  ] });
});

test('bad shapes, policy patterns and size limits produce fixed diagnostics', (t) => {
  const write = writer(t);
  const policy = fixture('policy');
  const clean = fixture('clean');
  const check = (result) => {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_INPUT: expected bounded local policy and tabular result fixtures\n');
  };
  for (const input of ['private malformed data', Buffer.from([0xff]), ' '.repeat(256 * 1024 + 1),
    { columns: ['a'], rows: [[1, 2]] }, { columns: Array(129).fill('a'), rows: [] },
    { columns: ['a'], rows: Array(501).fill([1]) }]) check(run(policy, write('sensitive-path', input)));
  for (const input of [
    { sensitivePatterns: [], rules: [] },
    { sensitivePatterns: ['a*b'], rules: [] },
    { sensitivePatterns: ['test'], rules: [{ pattern: 'test', treatment: 'masked' }] },
  ]) check(run(write('bad policy', input), clean));
  check(run(policy));
});
