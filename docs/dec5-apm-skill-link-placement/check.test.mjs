import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// Inputs are already-resolved synthetic identifiers in one inventory root.
// This example does not resolve paths or look up the filesystem.
function classify(target, { shared, acquired, sharedComplete, acquiredComplete }) {
  if (shared.includes(target)) return 'shared';
  if (!sharedComplete) return 'unknown';
  if (acquired.includes(target)) return 'acquired-only';
  return acquiredComplete ? 'absent' : 'unknown';
}

for (const { case: name, target, inventory, expected } of cases) {
  test(name, () => assert.equal(classify(target, inventory), expected));
}
