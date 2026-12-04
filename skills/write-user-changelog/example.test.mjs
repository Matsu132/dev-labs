import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const md = fs.readFileSync(new URL('./example.md', import.meta.url), 'utf8');
const blocks = [...md.matchAll(/```markdown\r?\n([\s\S]*?)\r?\n```/gu)].map((m) => m[1]);
assert.equal(blocks.length, 2);

test('the three confirmed user impacts are categorized and moved into the version draft', () => {
  const [draft, versioned] = blocks;
  assert.match(draft, /^## \[Unreleased\]\r?\n/u);
  const body = draft.slice(draft.indexOf('### '));
  assert.deepEqual([...body.matchAll(/^### (.+)$/gmu)].map((m) => m[1].trim()), ['Added','Changed','Fixed']);
  assert.equal([...body.matchAll(/^- /gmu)].length, 3);
  assert.match(versioned, /^## \[Unreleased\]\r?\n\r?\n## \[1\.8\.0\] - 2030-07-02\r?\n/u);
  assert.equal(versioned.slice(versioned.indexOf('### ')), body);
});

test('neither draft contains internal or unconfirmed work', () => {
  assert.match(md, /Omit as internal/u);
  assert.match(md, /Hold outside the changelog/u);
  for (const block of blocks) assert.doesNotMatch(block, /parser|SVG/iu);
});
