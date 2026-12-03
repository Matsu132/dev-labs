import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/check-fixture.mjs', import.meta.url));
const makeFixture = () => ({
  policy: {
    hosts: ['service.invalid', 'SERVICE.invalid', 'service.invalid:8443', 'service.INVALID'],
    origins: ['https://client.invalid', 'http://client.invalid', 'https://client.invalid'],
  },
  cases: [{ host: 'service.invalid', origin: 'https://client.invalid', expected: 'allow' }],
});

function expectFixture(input, flags, exit, expected) {
  const directory = mkdtempSync(join(tmpdir(), 'fixture-lint-'));
  try {
    const path = join(directory, 'private-fixture.json');
    const fixture = JSON.stringify(input);
    writeFileSync(path, fixture);
    const result = spawnSync(process.execPath, [cli, ...flags, path], { encoding: 'utf8' });
    assert.equal(result.status, exit);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout, JSON.stringify(expected) + '\n');
    assert.equal(readFileSync(path, 'utf8'), fixture, 'fixture must not be rewritten');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const lint = ['--lint-duplicates'];
const duplicateFindings = [
  { code: 'DUPLICATE_ALLOWLIST_ENTRY', group: 'hosts', index: 1 },
  { code: 'DUPLICATE_ALLOWLIST_ENTRY', group: 'hosts', index: 3 },
  { code: 'DUPLICATE_ALLOWLIST_ENTRY', group: 'origins', index: 2 },
];

test('lint is opt-in and reports only duplicate indexes and groups', () => {
  expectFixture(makeFixture(), [], 0, { findings: [] });
  expectFixture(makeFixture(), lint, 1, { findings: duplicateFindings });
});

test('different host ports and canonical origin schemes remain distinct', () => {
  const fixture = makeFixture();
  fixture.policy.hosts = ['service.invalid', 'service.invalid:8443'];
  fixture.policy.origins = ['https://client.invalid', 'http://client.invalid'];
  expectFixture(fixture, lint, 0, { findings: [] });
});

test('preserves case findings and gives invalid input precedence over lint', () => {
  const fixture = makeFixture();
  fixture.cases[0].expected = 'deny';
  expectFixture(fixture, lint, 1, {
    findings: [{ code: 'UNEXPECTED_DECISION', index: 0 }, ...duplicateFindings],
  });
  fixture.cases.push({ expected: 'unknown' });
  expectFixture(fixture, lint, 2, { code: 'INVALID_FIXTURE', index: 1 });
});
