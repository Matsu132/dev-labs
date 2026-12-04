import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function priorityState(annotations) {
  if (annotations === null || typeof annotations !== 'object' || Array.isArray(annotations)) {
    return 'invalid';
  }
  if (!Object.hasOwn(annotations, 'priority')) return 'omitted';
  const value = annotations.priority;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    return 'invalid';
  }
  return value === 0 ? 'zero' : 'nonzero';
}
function summarize(pairs) {
  const counts = { zeroRetained: 0, zeroOmitted: 0, bothOmitted: 0, invalid: 0, other: 0 };
  for (const { before, after } of pairs) {
    const a = priorityState(before);
    const b = priorityState(after);
    if (a === 'invalid' || b === 'invalid') counts.invalid++;
    else if (a === 'zero' && b === 'zero') counts.zeroRetained++;
    else if (a === 'zero' && b === 'omitted') counts.zeroOmitted++;
    else if (a === 'omitted' && b === 'omitted') counts.bothOmitted++;
    else counts.other++;
  }
  return counts;
}
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const fixture of cases) {
  test(fixture.label, () => assert.deepEqual(summarize(fixture.pairs), fixture.expected));
}
