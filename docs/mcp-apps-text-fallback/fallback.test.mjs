import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const saved = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));

function readPlainText(blocks) {
  const text = blocks.filter(x => x.type === 'text').map(x => x.text).join('\n');
  const counts = /^全(\d+)件、確認待ち(\d+)件。/.exec(text);
  const next = /^全\d+件、確認待ち\d+件。次は([^。\n]+。)$/.exec(text);
  return {total: counts ? Number(counts[1]) : null, pending: counts ? Number(counts[2]) : null, nextAction: next?.[1] ?? null};
}

test('the synthetic declaration links an optional app view and retains a standard result shape', () => {
  const tool = saved('tool.json');
  assert.equal(tool._meta.ui.resourceUri, 'ui://sample.invalid/task-summary');
  assert.deepEqual(tool.outputSchema.required, ['total', 'pending', 'nextAction']);
  assert.equal(tool._meta.ui.visibility, undefined);
});

test('plain text alone independently supplies both counts and an actionable next step', () => {
  const result = saved('result.json');
  const plain = readPlainText(result.content);
  assert.deepEqual(plain, {total: 3, pending: 1, nextAction: '確認待ちの項目を確認する。'});
  assert.deepEqual(plain, result.structuredContent);
});

test('structured details do not compensate for missing instructions in a text-only host', () => {
  const result = saved('missing-next-action.json');
  assert.deepEqual(result.structuredContent, saved('result.json').structuredContent);
  assert.deepEqual(readPlainText(result.content), {total: 3, pending: 1, nextAction: null});
});

test('the text example would detect count drift against structured details', () => {
  const result = saved('result.json');
  result.content[0].text = result.content[0].text.replace('全3件','全4件');
  assert.notDeepEqual(readPlainText(result.content), result.structuredContent);
});
