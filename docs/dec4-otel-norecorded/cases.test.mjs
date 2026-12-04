import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

function classify(x) {
  return x.noRecordedValue === true ? ['missing',x.time] : typeof x.value==='number' ? ['recorded',x.time,x.value] : ['unknown',x.time];
}

for (const [index, row] of cases.entries()) {
  test('fixture '+(index+1), () => assert.deepEqual(classify(row.input), row.expected));
}
