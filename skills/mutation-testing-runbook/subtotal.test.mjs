import assert from 'node:assert/strict';
import test from 'node:test';

function subtotal({ qualifies = (count) => count >= 10, fee = 5, empty = () => 0 } = {}) {
  return (count) => count === 0 ? empty() : count * 3 + (qualifies(count) ? fee : 0);
}

function check(fn) {
  assert.equal(fn(9), 27);
  assert.equal(fn(11), 38);
}

test('baseline assertions pass and detect the changed fee', () => {
  check(subtotal());
  assert.throws(() => check(subtotal({ fee: 6 })), { actual: 39, expected: 38 });
});

test('the reached threshold change goes undetected until the boundary is asserted', () => {
  const reached = [];
  const shifted = subtotal({ qualifies: (count) => {
    reached.push(count);
    return count > 10;
  } });
  check(shifted);
  assert.deepEqual(reached, [9, 11]);
  assert.equal(subtotal()(10), 35);
  assert.throws(() => assert.equal(shifted(10), 35), { actual: 30, expected: 35 });
});

test('zero-items return is not reached by the original scenarios', () => {
  let visits = 0;
  check(subtotal({ empty: () => { visits += 1; return 1; } }));
  assert.equal(visits, 0);
});

test('two integer predicates agree at representative points', () => {
  const alternative = subtotal({ qualifies: (count) => count > 9 });
  for (const count of [0, 1, 9, 10, 11, 100]) assert.equal(alternative(count), subtotal()(count));
});
