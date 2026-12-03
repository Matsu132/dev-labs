import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/compare-fixtures.mjs', import.meta.url));
const examplePath = fileURLToPath(new URL('../examples/policy-fixture.json', import.meta.url));
const proposedPath = fileURLToPath(new URL('../examples/proposed-policy.json', import.meta.url));
const example = () => JSON.parse(readFileSync(examplePath, 'utf8'));

function expectComparison(files, exit, report) {
  const result = spawnSync(process.execPath, [cli, ...files], { encoding: 'utf8' });
  assert.equal(result.status, exit);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, JSON.stringify(report) + '\n');
}

function withFixtures(base, proposed, testFiles) {
  const directory = mkdtempSync(join(tmpdir(), 'compare-fixtures-'));
  try {
    const files = [join(directory, 'private-baseline.json'), join(directory, 'private-proposal.json')];
    const data = [base, proposed].map(value => typeof value === 'string' ? value : JSON.stringify(value));
    files.forEach((path, i) => writeFileSync(path, data[i]));
    testFiles(files);
    files.forEach((path, i) => assert.equal(readFileSync(path, 'utf8'), data[i]));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('documented local comparison reports only changed case indexes', () => {
  expectComparison([examplePath, proposedPath], 1, { caseCount: 5, changedIndexes: [1] });
});

test('identical inputs remain unchanged even when a fixture expectation differs', () => {
  const base = example();
  base.cases[0].expected = 'deny';
  withFixtures(base, base.policy, files => expectComparison(files, 0, { caseCount: 5, changedIndexes: [] }));
});

test('reports changed decisions in case order but not denial reason changes alone', () => {
  const base = example();
  withFixtures(base, { hosts: ['other.invalid'], origins: [] }, files =>
    expectComparison(files, 1, { caseCount: 5, changedIndexes: [0, 1, 2] }));
});

test('invalid policy or fixture is redacted and exits 2', () => {
  const invalid = { code: 'INVALID_FIXTURE' };
  withFixtures(example(), { hosts: [], origins: [] }, files => expectComparison(files, 2, invalid));
  withFixtures('{', example().policy, files => expectComparison(files, 2, invalid));
  withFixtures(example(), ' '.repeat(65537), files => expectComparison(files, 2, invalid));
  expectComparison([examplePath], 2, invalid);
});
