import assert from 'node:assert/strict';
import test from 'node:test';

const sites = Object.freeze([
  Object.freeze({ file: 'card.js', kind: 'call', binding: 'owned-labels', name: 'formatBadge' }),
  Object.freeze({ file: 'other.js', kind: 'call', binding: 'other-labels', name: 'formatBadge' }),
  Object.freeze({ file: 'notes.md', kind: 'text', name: 'formatBadge' }),
]);

function preview(records) {
  return records.flatMap((record, index) => record.file === 'card.js'
    && record.kind === 'call' && record.binding === 'owned-labels' && record.name === 'formatBadge'
    ? [{ index, before: record, after: { ...record, name: 'renderBadge' } }]
    : []);
}

test('the preview identifies one exact edit and leaves inputs untouched', () => {
  const edits = preview(sites);
  assert.deepEqual(edits.map(({ before, after }) => [before.file, before.name, after.name]), [
    ['card.js', 'formatBadge', 'renderBadge'],
  ]);
  assert.deepEqual(sites.map(({ name }) => name), ['formatBadge', 'formatBadge', 'formatBadge']);
});

test('the scoped in-memory edit preserves exclusions and yields an empty second preview', () => {
  const updated = [...sites];
  for (const { index, before, after } of preview(sites)) {
    assert.equal(updated[index], before);
    updated[index] = after;
  }
  assert.equal(updated[0].name, 'renderBadge');
  assert.equal(updated[1], sites[1]);
  assert.equal(updated[2], sites[2]);
  assert.deepEqual(preview(updated), []);
});

test('both owned callable names return the same toy label', () => {
  const formatBadge = (text) => `[${text}]`;
  const renderBadge = (text) => `[${text}]`;
  assert.equal(formatBadge('Demo'), '[Demo]');
  assert.equal(renderBadge('Demo'), formatBadge('Demo'));
});
