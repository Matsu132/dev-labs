import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// Rows are [originalKey, generatedFlag, observedValue], not command strings.
// The expected table supplies original keys and the independently known values.
function compare(expectedRows, observed) {
  const expected = new Map(expectedRows.map(([key, , value]) => [key, value]));
  const flags = new Set();
  const keys = new Set();
  const findings = new Set();
  for (const [key, flag, value] of observed) {
    if (flags.has(flag)) findings.add('DUPLICATE_FLAG');
    if (keys.has(key)) findings.add('DUPLICATE_KEY');
    if (!expected.has(key)) findings.add('UNEXPECTED_KEY');
    else if (expected.get(key) !== value) findings.add('VALUE_MISMATCH');
    flags.add(flag);
    keys.add(key);
  }
  if ([...expected.keys()].some(key => !keys.has(key))) findings.add('MISSING_KEY');
  return [...findings].sort();
}

for (const { name, expectedRows, observed, findings } of cases) {
  test(name, () => assert.deepEqual(compare(expectedRows, observed), findings));
}
