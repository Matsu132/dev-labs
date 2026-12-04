import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// This normalizes a synthetic observation, not a protocol message or a client state machine.
function summarize({ connection, subscription, listSource, toolCall }) {
  return {
    connection,
    subscription: subscription ?? 'unknown',
    listSource: listSource ?? 'unknown',
    toolCall: toolCall ?? 'unknown',
  };
}

for (const { case: name, observed, expected } of cases) {
  test(name, () => assert.deepEqual(summarize(observed), expected));
}
