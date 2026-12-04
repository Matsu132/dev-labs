import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// Repository and ref values are explicit observations in the fixtures; no parsing.
function requestVersion({ explicitVersion, urlRef }) {
  if (explicitVersion !== undefined) return { value: explicitVersion, source: 'explicit' };
  if (urlRef !== undefined) return { value: urlRef, source: 'url-ref' };
  return { value: undefined, source: 'unspecified' };
}

function compare(left, right) {
  const [l, r] = [requestVersion(left), requestVersion(right)];
  const sameRepo = left.repository === right.repository;
  let requestedVersion = 'not-comparable';
  if (sameRepo) {
    if (l.value === undefined || r.value === undefined) requestedVersion = 'unrecorded';
    else requestedVersion = l.value === r.value ? 'same' : 'different';
  }
  return {
    repository: sameRepo ? 'same' : 'different',
    requestedVersion,
    leftSource: l.source,
    rightSource: r.source,
  };
}

for (const row of cases) {
  test(row.case, () => assert.deepEqual(compare(row.left, row.right), row.expected));
}
