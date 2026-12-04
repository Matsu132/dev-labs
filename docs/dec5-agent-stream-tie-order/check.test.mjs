import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

// Synthetic input rows: [id, tag, createdAtMs, insertionRankOrNull].
function expectedList(rows, tag, limit) {
  const groups = new Map();
  for (const row of rows.filter(row => row[1] === tag)) {
    const time = row[2];
    if (!groups.has(time)) groups.set(time, []);
    groups.get(time).push(row);
  }
  const ids = [];
  for (const time of [...groups.keys()].sort((a, b) => b - a)) {
    const group = groups.get(time);
    if (group.length > 1) {
      const ranks = group.map(row => row[3]);
      if (ranks.some(rank => !Number.isSafeInteger(rank))
          || new Set(ranks).size !== ranks.length) return null;
      group.sort((a, b) => b[3] - a[3]);
    }
    ids.push(...group.map(row => row[0]));
  }
  return ids.slice(0, limit);
}

for (const { name, rows, tag, limit, expected } of cases) {
  test(name, () => assert.deepEqual(expectedList(rows, tag, limit), expected));
}
