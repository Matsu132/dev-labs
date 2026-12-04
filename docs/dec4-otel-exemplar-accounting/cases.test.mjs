import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

function classify(x) {
  return Object.hasOwn(x, 'count') ? [x.count, x.sum] : [x.value];
}

for (const [index, row] of cases.entries()) {
  test('fixture '+(index+1), () => assert.deepEqual(classify(row.input), row.expected));
}
