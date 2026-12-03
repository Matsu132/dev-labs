import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name + '.json', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
const make = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'openapi readiness '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (name, input) => {
    const path = join(dir, name);
    writeFileSync(path, typeof input === 'string' || Buffer.isBuffer(input) ? input : JSON.stringify(input));
    return path;
  };
};

test('checks inherited parameter names from an in-document reference', () => {
  const result = run(fixture('clean'));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [] });
});

test('detects omissions, raw duplicates, and collisions from suffix removal, slug and truncation', () => {
  const result = run(fixture('drift'));
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /DO-NOT-PRINT|EXAMPLE-NOT-OUTPUT|different_fixture/);
  const { findings } = JSON.parse(result.stdout);
  assert.deepEqual(findings.map(({ code }) => code), [
    'OPERATION_ID_TOO_LONG', 'OPERATION_ID_TOO_LONG',
    'OPERATION_ID_DOUBLE_UNDERSCORE', 'MISSING_OPERATION_ID',
    'MISSING_OPERATION_TEXT', 'MISSING_PATH_PARAMETER', 'UNEXPECTED_PATH_PARAMETER',
    'DUPLICATE_OPERATION_ID', 'PROJECTED_NAME_COLLISION', 'PROJECTED_NAME_COLLISION',
  ]);
  assert.deepEqual(findings.filter(({ code }) => code === 'PROJECTED_NAME_COLLISION')
    .map(({ operations }) => operations.map(({ path }) => path)), [['/a', '/b'], ['/c', '/d']]);
  assert.equal(findings.find(({ code }) => code === 'MISSING_PATH_PARAMETER').count, 1);
});

test('matches upstream punctuation removal and separator normalization without folding case', (t) => {
  const paths = {
    '/one': { get: { operationId: 'Sample! name', summary: 'One' } },
    '/two': { get: { operationId: 'Sample.-name', summary: 'Two' } },
    '/three': { get: { operationId: 'sample name', summary: 'Three' } },
  };
  const result = run(make(t)('openapi.json', { openapi: '3.1.0', paths }));
  assert.equal(result.status, 1);
  const collisions = JSON.parse(result.stdout).findings;
  assert.equal(collisions.length, 1);
  assert.deepEqual(collisions[0].operations.map(({ path }) => path), ['/one', '/two']);
});

test('does not open external or chained references and does not claim unresolved parameter parity', (t) => {
  const write = make(t);
  write('external.json', { name: 'sample_id', in: 'path' });
  const doc = JSON.parse(readFileSync(fixture('clean')));
  const item = doc.paths['/items/{sample_id}'];
  item.parameters = [{ $ref: 'external.json' }, { $ref: 'https://example.invalid/unused' }];
  doc.paths['/referenced'] = { $ref: 'private-fixture.json' };
  const result = run(write('openapi.json', doc));
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /external\.json|example\.invalid|private-fixture/);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(({ code }) => code), [
    'UNRESOLVED_PARAMETER_REFERENCE', 'UNSUPPORTED_PATH_ITEM_REFERENCE',
  ]);
});

test('flags operations without useful labels without reading secrets, endpoints or example text', (t) => {
  const doc = { openapi: '3.1.0', paths: { '/test': { post: { operationId: '^#!', summary: '' } } },
    servers: [{ url: 'https://unused.invalid/example' }], security: [{ synthetic: [] }] };
  const result = run(make(t)('openapi.json', doc));
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /unused|synthetic|\^#!/);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(({ code }) => code), [
    'EMPTY_PROJECTED_NAME', 'MISSING_OPERATION_TEXT',
  ]);
});

test('malformed and over-limit files fail with a redacted diagnostic', (t) => {
  const write = make(t);
  for (const value of ['private synthetic malformed JSON', Buffer.from([0xff]), ' '.repeat(256 * 1024 + 1),
    { openapi: '3.1.0', paths: Object.fromEntries(Array.from({ length: 257 }, (_, i) => ['/' + i, {}])) }]) {
    const result = run(write('private-input.json', value));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_INPUT: expected one bounded local OpenAPI 3 JSON document\n');
  }
});
