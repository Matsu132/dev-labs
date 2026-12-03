import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { collectV2Tools } from '../examples/sdk-v2-adapter.mjs';

test('v2 raw adapter omits the first cursor, forwards an empty cursor, and stops at omission', async () => {
  const requests = [];
  const pages = [
    { tools: [{ name: 'first' }], nextCursor: '' },
    { tools: [{ name: 'last' }] },
  ];
  const tools = await collectV2Tools(async message => {
    requests.push(message);
    const page = pages.shift();
    assert.ok(page, 'no request after terminal page');
    return page;
  });

  assert.deepEqual(requests, [
    { method: 'tools/list' },
    { method: 'tools/list', params: { cursor: '' } },
  ]);
  assert.deepEqual(tools, [{ name: 'first' }, { name: 'last' }]);
});

test('standalone v2 adapter example works after build without a transport', () => {
  const file = fileURLToPath(new URL('../examples/sdk-v2-adapter.mjs', import.meta.url));
  const example = spawnSync(process.execPath, [file], { encoding: 'utf8' });
  assert.equal(example.status, 0, example.stderr);
  assert.deepEqual(JSON.parse(example.stdout), ['search', 'lookup']);
});
