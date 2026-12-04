import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { interpret } from './interpret.mjs';

const records = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const [index, row] of records.entries()) {
  test('saved synthetic case ' + (index + 1), () => {
    assert.deepEqual(interpret(row.input), row.expected);
  });
}
