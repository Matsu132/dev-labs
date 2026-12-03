import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name + '.json', import.meta.url));
const run = (...files) => spawnSync(process.execPath, [cli, ...files], { encoding: 'utf8', timeout: 3000 });
const alpha = fixture('alpha');
const beta = fixture('beta');
const gamma = fixture('gamma');

test('two catalogs report exact-name and byte-identical description collisions', () => {
  const result = run(alpha, beta);
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /synthetic phrase|server-/i);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(output.findings, [
    { code: 'CROSS_CATALOG_NAME', name: 'fetch_record', catalogs: ['alpha', 'beta'] },
    { code: 'IDENTICAL_DESCRIPTION', tools: [
      { catalog: 'alpha', name: 'version_a', occurrences: 1 },
      { catalog: 'beta', name: 'version_b', occurrences: 1 },
    ] },
    { code: 'WITHIN_CATALOG_NAME', name: 'fetch_record', catalog: 'alpha', occurrences: 2 },
  ]);
  assert.deepEqual(output.catalogs, [
    { label: 'alpha', toolCount: 3, descriptionBytes: 29 },
    { label: 'beta', toolCount: 2, descriptionBytes: 16 },
  ]);
});

test('three catalogs normalize case/whitespace only and are order independent', () => {
  const result = run(gamma, alpha, beta);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, run(beta, gamma, alpha).stdout);
  const output = JSON.parse(result.stdout);
  assert.equal(output.findings[0].catalogs.length, 2); // Names remain case sensitive.
  assert.deepEqual(output.findings[1].tools.map((tool) => tool.catalog), ['alpha', 'beta', 'gamma']);
  assert.equal(output.catalogs.find(({ label }) => label === 'gamma').descriptionBytes, 22);
});

test('clean result returns 0; absent/whitespace descriptions do not collide', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'catalog collision '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const left = join(dir, 'left data.json');
  const right = join(dir, 'right data.json');
  writeFileSync(left, JSON.stringify({ label: 'left', tools: [{ server: 's', name: 'one' }] }));
  writeFileSync(right, JSON.stringify({ label: 'right', tools: [{ server: 's', name: 'two', description: '  \t' }] }));
  const result = run(left, right);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).findings, []);
});

test('invalid inputs yield only a fixed diagnostic, never contents or paths', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-collision-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'private-path.json');
  const badData = [
    'malformed PRIVATE',
    Buffer.from([0xff]),
    ' '.repeat(256 * 1024 + 1),
    JSON.stringify({ label: 'bad/PRIVATE', tools: [] }),
    JSON.stringify({ label: 'other', tools: Array(501).fill({ server: 's', name: 'test' }) }),
    JSON.stringify({ label: 'other', tools: [{ server: 's', name: 'same' }, { server: 's', name: 'same' }] }),
  ];
  const check = (result) => {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^INVALID_CATALOG: [a-z ]+\n$/);
  };
  for (const data of badData) {
    writeFileSync(path, data);
    check(run(alpha, path));
  }
  check(run(alpha, alpha));
  check(run(alpha, dir));
  check(run(alpha, join(dir, 'missing.json')));
  assert.equal(run(alpha).status, 2);
  assert.equal(run(...Array(17).fill(alpha)).status, 2);
  assert.equal(run('--help').status, 0);
});
