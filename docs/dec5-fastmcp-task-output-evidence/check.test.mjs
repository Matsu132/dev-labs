import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const rows = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// One synthetic output contract: object with a required integer count.
function matchesContract(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.hasOwn(value, 'count') && Number.isInteger(value.count);
}

function classify({ kind, value }) {
  if (kind === 'schema-rejected') return 'schema-rejection-observed';
  if (kind !== 'returned') return 'output-unobserved';
  return matchesContract(value) ? 'matches-contract' : 'output-mismatch';
}

for (const { name, path, observation, expected } of rows) {
  test(`${path}: ${name}`, () => assert.equal(classify(observation), expected));
}
