import assert from 'node:assert/strict';
import { test } from 'node:test';

function due(deadline) { return Date.now() >= deadline; }

test('the deadline changes state at exactly the chosen millisecond', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000 });
  assert.equal(due(1_010), false);
  t.mock.timers.tick(9);
  assert.equal(Date.now(), 1_009);
  assert.equal(due(1_010), false);
  t.mock.timers.tick(1);
  assert.equal(Date.now(), 1_010);
  assert.equal(due(1_010), true);
});
