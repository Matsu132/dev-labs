import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

function matchesExpectedChanges({ before, expectedUris, after }) {
  const expected = structuredClone(before);
  for (const [index, uri] of Object.entries(expectedUris)) {
    const content = expected.messages[index]?.content;
    if (content?.type !== 'resource_link') return false;
    content.uri = uri;
  }
  return isDeepStrictEqual(expected, after);
}

for (const row of cases) {
  test(row.name, () => assert.equal(matchesExpectedChanges(row), row.matches));
}
