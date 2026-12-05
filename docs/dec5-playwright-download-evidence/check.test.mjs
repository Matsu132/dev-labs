import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const present = x => typeof x === 'string' && x.trim().length > 0;

function assess([first, second]) {
  const contents = [first, second].map(({ expectedContent, observedContent }) => {
    if (typeof expectedContent !== 'string' || typeof observedContent !== 'string') return 'unverified';
    return expectedContent === observedContent ? 'match' : 'mismatch';
  });
  let paths = 'unverified';
  if (!present(first.suggestedName) || first.suggestedName !== second.suggestedName) {
    paths = 'not-comparable';
  } else if (present(first.savedPath) && present(second.savedPath)) {
    paths = first.savedPath === second.savedPath ? 'same-reported-path' : 'distinct-reported-paths';
  }
  return { paths, contents };
}

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const { label, records, expected } of cases) {
  test(label, () => assert.deepEqual(assess(records), expected));
}
