import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const markdown = fs.readFileSync(new URL('./example.md', import.meta.url), 'utf8');
const block = markdown.match(/```text\r?\n([\s\S]*?)\r?\n```/u)?.[1];
assert.ok(block);
const rules = block.split(/\r?\n/u).map((line) => {
  const [pattern, ...owners] = line.split(' ');
  assert.match(pattern, /^(?:\/[a-z]+)+\/$/u);
  assert.ok(owners.length);
  for (const owner of owners) assert.match(owner, /^[a-z]+@example\.invalid$/u);
  return { pattern, owners };
});

// Model only this example's anchored directory patterns, not general CODEOWNERS syntax.
function resolve(path) {
  const matched = rules.filter(({ pattern }) => `/${path}`.startsWith(pattern));
  return matched.at(-1)?.owners ?? [];
}

test('the local rules give the four documented effective assignments', () => {
  assert.deepEqual(resolve('app/main.ts'), ['frontend@example.invalid']);
  assert.deepEqual(resolve('app/widgets/button.ts'), ['ui@example.invalid', 'accessibility@example.invalid']);
  assert.deepEqual(resolve('docs/guide.md'), ['writers@example.invalid']);
  assert.deepEqual(resolve('scripts/check.mjs'), []);
});
