import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

function countObservations(expected, events) {
  const counts = {expectedGroup: 0, otherGroup: 0, groupUnknown: 0, otherSubscription: 0};
  for (const row of events) {
    if (row.subscriptionId !== expected.subscriptionId) counts.otherSubscription++;
    else if (typeof row.group !== 'string' || !row.group.trim()) counts.groupUnknown++;
    else if (row.group === expected.group) counts.expectedGroup++;
    else counts.otherGroup++;
  }
  return counts;
}

for (const [i, fixture] of cases.entries()) {
  test('saved fixture ' + (i + 1), () => {
    assert.deepEqual(countObservations(fixture.expected, fixture.events), fixture.counts);
  });
}
