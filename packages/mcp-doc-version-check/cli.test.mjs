import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name + '.json', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });

test('reports mismatch, missing, and non-exact catalog versions without echoing inputs', () => {
  const catalog = fixture('catalog');
  const a = fixture('result-a');
  const b = fixture('result-b');
  const result = run(catalog, a, b);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, run(catalog, b, a).stdout);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [
    { code: 'CATALOG_VERSION_NOT_EXACT', library: 'ranged' },
    { code: 'CATALOG_VERSION_NOT_EXACT', library: 'tagged' },
    { code: 'RESULT_VERSION_MISMATCH', library: 'mismatch' },
    { code: 'RESULT_VERSION_MISSING', library: 'missing' },
  ] });
});

function tempWriter(t) {
  const dir = mkdtempSync(join(tmpdir(), 'docs version '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (name, input) => {
    const path = join(dir, name + '.json');
    writeFileSync(path, typeof input === 'string' || Buffer.isBuffer(input) ? input : JSON.stringify(input));
    return path;
  };
}

test('compares exact prerelease and build suffixes without inspecting document text', (t) => {
  const write = tempWriter(t);
  const build = '1.3.0-rc.1+example';
  const catalog = write('catalog', { libraries: [{ library: 'sample', version: build }] });
  const results = write('sample', { results: [{ library: 'sample', version: build, text: 'private synthetic example' }] });
  const clean = run(catalog, results);
  assert.equal(clean.status, 0, clean.stderr);
  assert.deepEqual(JSON.parse(clean.stdout), { findings: [] });
  const mismatch = run(catalog, write('changed', { results: [{ library: 'sample', version: '1.3.0-rc.1+other' }] }));
  assert.equal(mismatch.status, 1);
  assert.deepEqual(JSON.parse(mismatch.stdout).findings, [{ code: 'RESULT_VERSION_MISMATCH', library: 'sample' }]);
});

test('recognizes documented selector syntax without resolving a range', (t) => {
  const write = tempWriter(t);
  const versions = ['latest', 'next-beta', '^1.2.3', '~2.0', '1.x', '*', '1.2', '1.0.0 - 2.0.0', '1.0.0-rc.1 || 2.0.0', '1.0.0-rc.1 - 2.0.0', '1.0.0-rc.1+build || 2.x', '>= 1.0.0 <2.0.0 || 3.x', 'v1.2.3'];
  const libraries = versions.map((version, n) => ({ library: 'test' + n, version }));
  const catalog = write('catalog', { libraries });
  const results = write('result', { results: libraries.map(({ library }) => ({ library, version: '1.2.3' })) });
  const result = run(catalog, results);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(JSON.parse(result.stdout).findings.length, versions.length);
  assert.ok(JSON.parse(result.stdout).findings.every((finding) => finding.code === 'CATALOG_VERSION_NOT_EXACT'));
});

test('invalid files, rows, or versions report no underlying data or partial findings', (t) => {
  const write = tempWriter(t);
  const catalog = write('catalog source', { libraries: [{ library: 'sample', version: '1.2.3' }] });
  const bad = [
    'private malformed JSON',
    ' '.repeat(256 * 1024 + 1),
    Buffer.from([0xff]),
    { results: [] },
    { results: Array(501).fill({ library: 'sample', version: '1.2.3' }) },
    { results: [{ library: 'unexpected', version: '2.0.0' }] },
    { results: [{ library: 'sample', version: '2.0.0' }, { library: 'sample', version: '1.2.3-01' }] },
    { results: [{ library: 'sample', version: '1.0.0-01 || 2.0.0' }] },
    { results: [{ library: 'sample', version: '1.0.0-01 - 2.0.0' }] },
    { results: [{ library: 'sample', version: 'https://invalid.example/' }] },
    { results: [{ library: 'sample', version: 123 }] },
  ];
  for (const [n, input] of bad.entries()) {
    const result = run(catalog, write('private fixture ' + n, input));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_SNAPSHOT: expected bounded local catalog and result fixtures\n');
  }
  assert.equal(run(catalog).status, 2);
  assert.equal(run(...Array(17).fill(catalog)).status, 2);
  assert.equal(run('--help').status, 0);
});
