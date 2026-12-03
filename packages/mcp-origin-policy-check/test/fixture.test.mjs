import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/check-fixture.mjs', import.meta.url));
const example = new URL('../examples/policy-fixture.json', import.meta.url);
const fixture = () => JSON.parse(readFileSync(example, 'utf8'));

function expectCli(args, status, report) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.equal(result.status, status);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, JSON.stringify(report) + '\n');
}

function withFixture(input, callback) {
  const dir = mkdtempSync(join(tmpdir(), 'origin-fixture-'));
  try {
    const path = join(dir, 'private-policy.json');
    writeFileSync(path, typeof input === 'string' ? input : JSON.stringify(input));
    callback(path);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('checks the synthetic example with matching allow and deny decisions', () => {
  expectCli([fileURLToPath(example)], 0, { findings: [] });
});

test('reports only indexes and stable codes for unexpected decisions', () => {
  const input = fixture();
  input.cases[0].expected = 'deny';
  input.cases[3].expected = 'allow';
  withFixture(input, path => expectCli([path], 1, { findings: [
    { code: 'UNEXPECTED_DECISION', index: 0 }, { code: 'UNEXPECTED_DECISION', index: 3 },
  ] }));
});

test('rejects invalid case structure with only its index', () => {
  const input = fixture();
  input.cases[1].expected = 'unknown';
  withFixture(input, path => expectCli([path], 2, { code: 'INVALID_FIXTURE', index: 1 }));
});

test('rejects excessive cases, oversized data, malformed JSON and missing argument', () => {
  const report = { code: 'INVALID_FIXTURE' };
  const input = fixture();
  input.cases = Array.from({ length: 129 }, () => ({ expected: 'deny' }));
  for (const data of [input, ' '.repeat(65537), '{']) {
    withFixture(data, path => expectCli([path], 2, report));
  }
  expectCli([], 2, report);
});

test('rejects invalid allowlist and non-file input without emitting paths', () => {
  const input = fixture();
  input.policy.hosts = [];
  withFixture(input, path => expectCli([path], 2, { code: 'INVALID_FIXTURE' }));
  expectCli([tmpdir()], 2, { code: 'INVALID_FIXTURE' });
});

test('accepts matching Host and Origin denial reasons', () => {
  const input = fixture();
  input.cases[2].expectedReason = 'host';
  input.cases[3].expectedReason = 'origin';
  withFixture(input, path => expectCli([path], 0, { findings: [] }));
});

test('reports the index and code only when the wrong predicate denies a case', () => {
  const input = fixture();
  input.cases[2].expectedReason = 'origin';
  input.cases[3].expectedReason = 'host';
  withFixture(input, path => expectCli([path], 1, { findings: [
    { code: 'UNEXPECTED_DENIAL_REASON', index: 2 },
    { code: 'UNEXPECTED_DENIAL_REASON', index: 3 },
  ] }));
});

test('reports a decision mismatch only if a row expecting denial is allowed', () => {
  const input = fixture();
  input.cases[1].expected = 'deny';
  input.cases[1].expectedReason = 'host';
  withFixture(input, path => expectCli([path], 1, {
    findings: [{ code: 'UNEXPECTED_DECISION', index: 1 }],
  }));
});

test('rejects malformed reasons and reasons on expected allows without printing values', () => {
  for (const expectedReason of ['unrecognized', null, true]) {
    const input = fixture();
    input.cases[3].expectedReason = expectedReason;
    withFixture(input, path => expectCli([path], 2, { code: 'INVALID_FIXTURE', index: 3 }));
  }
  const input = fixture();
  input.cases[0].expectedReason = 'host';
  withFixture(input, path => expectCli([path], 2, { code: 'INVALID_FIXTURE', index: 0 }));
});
