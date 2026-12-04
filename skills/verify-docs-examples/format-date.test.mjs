import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const instant = new Date('2030-01-02T23:15:00.000Z');
const markdown = fs.readFileSync(new URL('./example.md', import.meta.url), 'utf8');
const expectedBlocks = [...markdown.matchAll(
  /<!-- expected-output:start -->\r?\n```text\r?\n([^\r\n]*)\r?\n```\r?\n<!-- expected-output:end -->/gu,
)];
assert.equal(expectedBlocks.length, 1, 'example must contain one marked output block');
const expected = expectedBlocks[0][1];

const oldFormat = (value) => `Guide updated: ${value.toISOString()}`;
const formatDate = (value) => `Guide updated: ${value.toISOString().slice(0, 10)}`;

test('the old timestamp output fails the documented comparison', () => {
  assert.throws(() => assert.equal(oldFormat(instant), expected), {
    name: 'AssertionError',
    actual: 'Guide updated: 2030-01-02T23:15:00.000Z',
    expected,
  });
});

test('the fixed UTC date output matches the documented example', () => {
  assert.equal(formatDate(instant), expected);
});
