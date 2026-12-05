import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function classify(record) {
  const result = (status, accepted = null, omitted = null) => ({ status, accepted, omitted });
  if (record?.scope !== 'backend') return result('unknown');

  const { outcome, negotiated, failure, accepted, omitted } = record;
  if (outcome === 'skipped' && negotiated === 'legacy' &&
      accepted === undefined && omitted === undefined) {
    return result('legacy-skipped');
  }
  if (outcome === 'failed' && (failure === 'invalid-page' || failure === 'read')) {
    return result('listing-failed');
  }
  if (outcome !== 'complete' || failure !== undefined ||
      ![accepted, omitted].every(x => Number.isSafeInteger(x) && x >= 0)) {
    return result('unknown');
  }
  return result(omitted > 0 ? 'entries-omitted' : accepted > 0 ? 'listed' : 'confirmed-empty',
    accepted, omitted);
}

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const { label, record, expected } of cases) {
  test(label, () => assert.deepEqual(classify(record), expected));
}
