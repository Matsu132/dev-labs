import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function classify({ sdk, version, evidence }) {
  const bySdk = evidence.filter(record => record.sdk === sdk);
  if (bySdk.some(record =>
    record.kind === 'release-note' &&
    record.version === version &&
    record.includesExtension === true
  )) return 'RELEASE_CONFIRMED';
  if (bySdk.some(record => record.kind === 'upstream-merge')) return 'MERGED_ONLY';
  return 'UNCONFIRMED';
}

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const example of cases) {
  test(example.label, () => assert.equal(classify(example), example.expected));
}
