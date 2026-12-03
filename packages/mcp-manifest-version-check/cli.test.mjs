import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (set, name) => fileURLToPath(new URL('fixtures/' + set + '/' + name, import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });

test('agreeing snapshots across five formats pass and independent packages are opt-in', () => {
  const paths = ['server.json', 'package.json', 'pyproject.toml', 'manifest.json', 'plugin.json'].map((name) => fixture('agree', name));
  const result = run('--lockstep-package-index', '0', ...paths);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [] });
  const independent = run('--lockstep-package-index', '1', ...paths);
  assert.equal(independent.status, 1);
  assert.deepEqual(JSON.parse(independent.stdout).findings.map(({ code }) => code), ['SERVER_PACKAGE_VERSION_DRIFT']);
});

test('drift, invalid SemVer and opted-in package drift use fixed paths and stable order', () => {
  const paths = ['server.json', 'package.json', 'manifest.json'].map((name) => fixture('drift', name));
  const args = ['--lockstep-package-index', '0'];
  const result = run(...args, ...paths);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, run(...args, ...paths.reverse()).stdout);
  assert.doesNotMatch(result.stdout, /private-value|fixtures\//);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'SERVER_PACKAGE_VERSION_DRIFT', fields: [
      { file: 'server.json', path: '/version', version: '1.2.3' },
      { file: 'server.json', path: '/packages/0/version', version: '1.2.2' },
    ] },
    { code: 'INVALID_SEMVER', file: 'manifest.json', path: '/version' },
    { code: 'MANIFEST_VERSION_DRIFT', fields: [
      { file: 'server.json', path: '/version', version: '1.2.3' },
      { file: 'package.json', path: '/version', version: '1.3.0' },
    ] },
  ]);
});

test('insufficient input is explicit for zero, one, or just one readable file', () => {
  const server = fixture('agree', 'server.json');
  for (const args of [[], [server]]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.deepEqual(JSON.parse(result.stdout).findings, [{ code: 'INSUFFICIENT_INPUT' }]);
  }
  const missing = fileURLToPath(new URL('fixtures/absent/plugin.json', import.meta.url));
  const result = run(server, missing);
  assert.equal(result.status, 2);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'UNREADABLE_MANIFEST', file: 'plugin.json' },
    { code: 'INSUFFICIENT_INPUT' },
  ]);
});

test('bounded files and strict TOML snapshot avoid accidental version inference', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'manifest version '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const good = fixture('agree', 'server.json');
  const toml = join(dir, 'pyproject.toml');
  const json = join(dir, 'package.json');
  writeFileSync(toml, '[tool.unrelated]\nversion = "1.2.3"\n');
  writeFileSync(json, ' '.repeat(256 * 1024 + 1));
  const result = run(good, toml, json);
  assert.equal(result.status, 2);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(({ code }) => code), [
    'UNREADABLE_MANIFEST', 'UNREADABLE_MANIFEST', 'INSUFFICIENT_INPUT',
  ]);
  const invalid = run('--lockstep-package-index', '63', good, fixture('agree', 'plugin.json'));
  assert.equal(invalid.status, 2);
  assert.deepEqual(JSON.parse(invalid.stdout).findings, [
    { code: 'INVALID_LOCKSTEP_INDEX', file: 'server.json', path: '/packages/63' },
  ]);
  assert.equal(run(good, good).status, 2);
  assert.equal(run('--lockstep-package-index', '64', good).status, 2);
  assert.equal(run('--help').status, 0);
});
