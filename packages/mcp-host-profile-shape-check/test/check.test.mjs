import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = fileURLToPath(new URL('../fixtures/sample.json', import.meta.url));
function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}
function custom(t, data) {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-profile-shape-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
test('checks declared source/target roots and classifies fields without echoing them', () => {
  const result = run(example);
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.counts, { supported: 5, manual: 2, editorOnly: 2, unsupported: 1 });
  assert.deepEqual(report.findings.map((finding) => finding.code), [
    'target-root-mismatch', 'editor-only-root', 'manual-review', 'editor-only-field',
    'manual-review', 'editor-only-field', 'unsupported-field',
  ]);
  assert.doesNotMatch(result.stdout, /unknownExample|headers|envFile/);
});
test('reports reverse direction and transport-mismatched fields', (t) => {
  const data = { schemaVersion: 1, source: 'copilot-portable', target: 'vscode-editor',
    rootKeys: ['mcpServers'], entries: [{ transport: 'http', fieldKeys: ['type', 'command', 'tools'] }] };
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings.map((f) => f.code),
    ['target-root-mismatch', 'missing-common-field', 'unsupported-field', 'unsupported-field']);
});
test('both synthetic inventory roots can describe a clean common subset', (t) => {
  const data = JSON.parse(readFileSync(example));
  data.rootKeys = ['servers', 'mcpServers'];
  data.entries = [{ transport: 'sse', fieldKeys: ['type', 'url'] }];
  const result = custom(t, data);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout).counts, { supported: 2, manual: 0, editorOnly: 0, unsupported: 0 });
});
test('rejects raw config/value-shaped entries, duplicate fields and oversized files', (t) => {
  const data = JSON.parse(readFileSync(example));
  for (const result of [run(), custom(t, { servers: {} }),
    custom(t, { ...data, entries: [{ transport: 'stdio', fieldKeys: ['env', 'env'] }] }),
    custom(t, { ...data, entries: [{ transport: 'stdio', fieldKeys: ['env'], env: {} }] }),
    custom(t, Buffer.alloc(128 * 1024 + 1, 32))]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});

test('editor sandbox keys are editor-only for stdio and unsupported for HTTP or SSE', (t) => {
  const data = JSON.parse(readFileSync(example));
  data.rootKeys = ['servers','mcpServers','sandbox'];
  data.entries = ['stdio','http','sse'].map((transport) => ({ transport,
    fieldKeys:['type', transport === 'stdio' ? 'command' : 'url', 'sandboxEnabled', 'sandbox'] }));
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).counts, { supported:6, manual:0, editorOnly:2, unsupported:4 });
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    {code:'editor-only-root',rootIndex:2},
    {entryIndex:0,fieldIndex:2,code:'editor-only-field'},{entryIndex:0,fieldIndex:3,code:'editor-only-field'},
    {entryIndex:1,fieldIndex:2,code:'unsupported-field'},{entryIndex:1,fieldIndex:3,code:'unsupported-field'},
    {entryIndex:2,fieldIndex:2,code:'unsupported-field'},{entryIndex:2,fieldIndex:3,code:'unsupported-field'},
  ]);
});
