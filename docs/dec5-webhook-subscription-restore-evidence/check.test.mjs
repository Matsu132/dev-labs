import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// Read a synthetic observation. Keep/remove are labels, not storage operations.
function summarize({ inbox, unsubscribe }) {
  const removable = unsubscribe === 'confirmed' || unsubscribe === 'server-absent';
  return { inbox, row: removable ? 'remove' : 'keep' };
}
for (const { name, inbox, unsubscribe, expected } of cases) {
  test(name, () => assert.deepEqual(summarize({ inbox, unsubscribe }), expected));
}
