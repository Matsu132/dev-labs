import assert from 'node:assert/strict';
import test from 'node:test';

const wrap = (text) => `[${text}]`;
const old = (text) => wrap(text.trimEnd());
const fixed = (text) => wrap(text.trim());
const withStyle = (text, style = 'brackets') => style === 'parentheses' ? `(${text.trimEnd()})` : old(text);
function withRecord(input) {
  if (typeof input !== 'object' || input === null || typeof input.text !== 'string') {
    throw new TypeError('expected a text record');
  }
  return old(input.text);
}

test('patch: the same call form now returns the documented result', () => {
  assert.equal(old(' Demo '), '[ Demo]');
  assert.equal(fixed(' Demo '), '[Demo]');
  assert.equal(old('Demo'), fixed('Demo'));
});

test('minor: the optional style preserves existing behavior', () => {
  for (const text of ['Demo', ' Demo ', '']) assert.equal(withStyle(text), old(text));
  assert.equal(withStyle('Demo', 'parentheses'), '(Demo)');
});

test('major: the existing string caller can no longer call the record-only form', () => {
  assert.equal(old('Demo'), '[Demo]');
  assert.throws(() => withRecord('Demo'), /expected a text record/);
  assert.equal(withRecord({ text: 'Demo' }), '[Demo]');
});
