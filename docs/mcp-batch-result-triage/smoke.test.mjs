import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const cli = path('../../packages/mcp-result-contract-check/dist/src/cli.js');
const valid = 'valid.json';
const badSchema = 'schema-finding.json';
const malformed = 'malformed.txt';
const cases = [
  [[valid, badSchema, malformed], 2, [[], ['SCHEMA_type'], ['INVALID_INPUT']]],
  [[valid, badSchema, valid], 1, [[], ['SCHEMA_type'], []]],
  [[valid, valid, valid], 0, [[], [], []]],
  [[malformed, valid, badSchema], 2, [['INVALID_INPUT'], [], ['SCHEMA_type']]],
];

for (const [inputs, status, codes] of cases) {
  test(inputs.join(', ') + ' exits ' + status, () => {
    const r = spawnSync(process.execPath, [cli, '--batch', path('schema.json'), ...inputs.map(path)], { encoding: 'utf8', timeout: 5_000 });
    assert.ifError(r.error);
    assert.equal(r.stderr, '');
    assert.equal(r.status, status);
    assert.deepEqual(JSON.parse(r.stdout), {
      results: codes.map((list, index) => ({ index, findings: list.map((code) => ({ severity: 'error', code })) })),
    });
  });
}
