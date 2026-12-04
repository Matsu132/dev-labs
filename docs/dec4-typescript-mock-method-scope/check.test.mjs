import assert from 'node:assert/strict';
import { test } from 'node:test';

const labels = { format(color) { return color.toUpperCase(); } };

test('a context mock records one ordinary method call', t => {
  const mock = t.mock.method(labels, 'format', color => 'mock: ' + color);
  assert.equal(labels.format('green'), 'mock: green');
  assert.equal(mock.mock.callCount(), 1);
  assert.deepEqual(mock.mock.calls[0].arguments, ['green']);
});
test('the next test in the same file sees the original method', () => {
  assert.equal(labels.format('green'), 'GREEN');
});
