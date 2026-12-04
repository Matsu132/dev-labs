import assert from 'node:assert/strict';
import test from 'node:test';

const fixedClock = () => new Date('2030-01-02T12:00:00.000Z');
const oldSnapshot = 'Release draft\nDate: 2030-01-02\n';
const approvedSnapshot = 'Release preview\nDate: 2030-01-02\n';

function renderReleaseCard(title, clock) {
  return `${title}\nDate: ${clock().toISOString().slice(0, 10)}\n`;
}

test('the saved baseline is reproducible with the pinned clock', () => {
  for (let pass = 0; pass < 2; pass += 1) {
    assert.equal(renderReleaseCard('Release draft', fixedClock), oldSnapshot);
  }
});

test('accept only the requested title change', () => {
  const actual = renderReleaseCard('Release preview', fixedClock);
  assert.equal(actual, approvedSnapshot);
  assert.equal(actual.split('\n')[1], oldSnapshot.split('\n')[1]);
});

test('reject a new title paired with a removed date', () => {
  const regressedOutput = 'Release preview\n';
  assert.throws(() => assert.equal(regressedOutput, approvedSnapshot), {
    name: 'AssertionError',
  });
  assert.doesNotMatch(regressedOutput, /^Date: 2030-01-02$/mu);
});
