import assert from 'node:assert/strict';
import test from 'node:test';

const oldOnly = Object.freeze({ label: 'A', color: 'blue' });
const both = Object.freeze({ label: 'A', displayLabel: 'A', color: 'blue' });
const newOnly = Object.freeze({ displayLabel: 'A', color: 'blue' });
const conflict = Object.freeze({ label: 'A', displayLabel: 'B', color: 'blue' });

function read(record, field) {
  if (typeof record[field] !== 'string') throw new Error(`missing ${field}`);
  return record[field];
}

function migrate(record) {
  const label = read(record, 'label');
  if (!Object.hasOwn(record, 'displayLabel')) return { ...record, displayLabel: label };
  if (record.displayLabel !== label) throw new Error('label conflict');
  return record;
}

function contract(record) {
  const { label, ...remaining } = record;
  assert.equal(read(remaining, 'displayLabel'), label);
  return remaining;
}

test('old and new readers have different compatibility windows', () => {
  assert.equal(read(oldOnly, 'label'), 'A');
  assert.equal(read(both, 'label'), read(both, 'displayLabel'));
  assert.equal(read(newOnly, 'displayLabel'), 'A');
  assert.throws(() => read(oldOnly, 'displayLabel'), /missing displayLabel/);
  assert.throws(() => read(newOnly, 'label'), /missing label/);
});

test('backfill preserves input and unrelated fields and does no work on rerun', () => {
  const migrated = migrate(oldOnly);
  assert.deepEqual(migrated, both);
  assert.equal(Object.hasOwn(oldOnly, 'displayLabel'), false);
  assert.equal(migrate(migrated), migrated);
});

test('conflicts block contraction instead of choosing a winner', () => {
  assert.equal(read(conflict, 'label'), 'A');
  assert.throws(() => migrate(conflict), /label conflict/);
  assert.throws(() => contract(conflict), { name: 'AssertionError' });
});

test('the contracted record needs explicit recovery for old readers', () => {
  const final = contract(migrate(oldOnly));
  assert.deepEqual(final, newOnly);
  assert.throws(() => read(final, 'label'), /missing label/);
});
