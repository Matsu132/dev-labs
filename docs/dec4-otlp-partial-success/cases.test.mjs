import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

function classify(x) {
  return x.httpStatus !== 200 ? 'outside-example' : x.partialSuccess === undefined ? 'full' : Number(x.partialSuccess.rejectedSpans) > 0 ? 'partially-rejected' : x.partialSuccess.errorMessage ? 'warning-only' : 'outside-example';
}

for (const [index, row] of cases.entries()) {
  test('fixture '+(index+1), () => assert.deepEqual(classify(row.input), row.expected));
}
