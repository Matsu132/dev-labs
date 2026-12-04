import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const outcomes = new Set(['passed', 'failed', 'not-measured']);
const kinds = new Set(['required', 'not-scored']);

function summarize(rows) {
  const byRevision = new Map();
  for (const row of rows) {
    if (!row || typeof row.revision !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.revision) ||
        typeof row.id !== 'string' || !/^[a-z0-9-]+$/.test(row.id) ||
        !kinds.has(row.kind) || !outcomes.has(row.outcome)) {
      throw new Error('invalid observation');
    }
    const { revision, id, kind, outcome } = row;
    if (!byRevision.has(revision)) {
      byRevision.set(revision, {
        seen: new Set(), revision, requiredPassed: 0, requiredFailed: 0,
        requiredNotMeasured: 0, notScoredFailed: 0, notScoredNotMeasured: 0,
      });
    }
    const bucket = byRevision.get(revision);
    if (bucket.seen.has(id)) throw new Error('duplicate revision and scenario');
    bucket.seen.add(id);
    if (kind === 'required') {
      if (outcome === 'passed') bucket.requiredPassed++;
      else if (outcome === 'failed') bucket.requiredFailed++;
      else bucket.requiredNotMeasured++;
    } else {
      if (outcome === 'failed') bucket.notScoredFailed++;
      if (outcome === 'not-measured') bucket.notScoredNotMeasured++;
    }
  }
  return Array.from(byRevision.values(), ({ seen, ...counts }) => {
    const measured = counts.requiredPassed + counts.requiredFailed;
    return {
      ...counts,
      measuredRequiredRatio: measured ? counts.requiredPassed + '/' + measured : null,
      requiredCoverageComplete: counts.requiredNotMeasured === 0,
    };
  });
}

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const example of cases) {
  test(example.label, () => {
    if (example.error) assert.throws(() => summarize(example.rows), { message: example.error });
    else assert.deepEqual(summarize(example.rows), example.expected);
  });
}
