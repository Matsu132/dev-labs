import assert from 'node:assert/strict';
import test from 'node:test';

const numericSort = input => [...input].sort((a, b) => a - b);
const wrongSort = input => [...input].sort();
const boundary = [-10, -2, 0, 2, 10];
function* generate() {
  yield [];
  for (const value of boundary) yield [value];
  // A composed case demonstrates shrinking before the exhaustive pairs start.
  yield [2, 10, 0];
  for (const a of boundary) for (const b of boundary) yield [a, b];
}

function counts(values) {
  const map = new Map();
  for (const value of values) map.set(value, (map.get(value) ?? 0) + 1);
  return map;
}

function property(sort, sample) {
  const input = [...sample];
  const output = sort(input);
  if (input.length !== sample.length || input.some((v, i) => v !== sample[i])) return 'INPUT_CHANGED';
  const expected = counts(sample);
  const actual = counts(output);
  if (expected.size !== actual.size || [...expected].some(([value, n]) => actual.get(value) !== n)) {
    return 'MULTISET_CHANGED';
  }
  if (output.some((value, i) => i > 0 && output[i - 1] > value)) return 'NOT_NONDECREASING';
  return null;
}

function firstFailure(sort, cases) {
  let ordinal = 0;
  for (const input of cases) {
    ordinal++;
    const code = property(sort, input);
    if (code) return { ordinal, input, code };
  }
  return null;
}

function shrinkByDeletion(sort, failure) {
  let current = [...failure.input];
  for (;;) {
    const smaller = current
      .map((_, i) => current.filter((__, j) => j !== i))
      .find(candidate => property(sort, candidate) === failure.code);
    if (smaller === undefined) return current;
    current = smaller;
  }
}

test('the numeric implementation satisfies every generated boundary case', () => {
  assert.equal([...generate()].length, 32);
  assert.equal(firstFailure(numericSort, generate()), null);
});

test('records, replays and shrinks the intentional failure by the same property', () => {
  const failure = firstFailure(wrongSort, generate());
  assert.deepEqual(failure, { ordinal: 7, input: [2, 10, 0], code: 'NOT_NONDECREASING' });
  const replay = [...generate()][failure.ordinal - 1];
  assert.equal(property(wrongSort, replay), failure.code);
  assert.deepEqual(shrinkByDeletion(wrongSort, failure), [2, 10]);
});

test('the fixed small regression distinguishes numeric and lexicographic order', () => {
  assert.deepEqual(numericSort([2, 10]), [2, 10]);
  assert.deepEqual(wrongSort([2, 10]), [10, 2]);
});
