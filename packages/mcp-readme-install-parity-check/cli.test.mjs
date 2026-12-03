import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name, import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
const manifest = fixture('server.json');
const fenced = (object) => '~~~JSON\n' + JSON.stringify(object) + '\n~~~\n';
function writer(t) {
  const dir = mkdtempSync(join(tmpdir(), 'README parity '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (name, input) => {
    const path = join(dir, name);
    writeFileSync(path, typeof input === 'string' || Buffer.isBuffer(input) ? input : JSON.stringify(input));
    return path;
  };
}

test('matching scoped npm and normalized PyPI examples pass, honoring package pins', () => {
  const result = run(fixture('matching.md'), manifest);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [] });
});

test('stable command, package and bidirectional environment findings omit raw arguments and values', () => {
  const result = run(fixture('drift.md'), manifest);
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /inert-secret|inert-unknown|@example|fixture/);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'PACKAGE_ARGUMENT_NOT_DECLARED', line: 3, config: 'mcpServers', index: 0, command: 'npx' },
    { code: 'COMMAND_NOT_DECLARED', line: 3, config: 'mcpServers', index: 1 },
    { code: 'README_ENV_NOT_DECLARED', line: 3, config: 'mcpServers', index: 2, command: 'npx', name: 'SYNTHETIC_EXTRA' },
    { code: 'REQUIRED_ENV_NOT_DOCUMENTED', packageIndex: 0, name: 'SYNTHETIC_REQUIRED' },
    { code: 'REQUIRED_ENV_NOT_DOCUMENTED', packageIndex: 1, name: 'PYTHON_SAMPLE' },
  ]);
});

test('unrelated/remote snippets are not mistaken for install examples', (t) => {
  const write = writer(t);
  const readme = write('README.md', fenced({ sample: 'arbitrary' }) + fenced({ servers: { sample: { url: 'https://unused.invalid' } } }));
  const result = run(readme, manifest);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(({ code }) => code), [
    'NO_CLIENT_CONFIG', 'REQUIRED_ENV_NOT_DOCUMENTED', 'REQUIRED_ENV_NOT_DOCUMENTED',
  ]);
});

test('runtime flag values cannot be mistaken for package selectors', (t) => {
  const write = writer(t);
  const readme = write('README.md', fenced({ servers: {
    bad: { command: 'npx', args: ['different-package', '@example/fixture'] },
    badFlag: { command: 'npx', args: ['--package', '@example/fixture', 'different-package'] },
    badPin: { command: 'npx', args: ['@example/fixture@2.0.0'] },
  } }));
  const result = run(readme, manifest);
  assert.deepEqual(JSON.parse(result.stdout).findings.slice(0, 3).map(({ code }) => code), [
    'PACKAGE_ARGUMENT_NOT_DECLARED', 'UNSUPPORTED_ARGUMENT_LAYOUT', 'PACKAGE_ARGUMENT_NOT_DECLARED',
  ]);
});

test('supports explicit custom runtime hints and basic OCI container args without execution', (t) => {
  const write = writer(t);
  const config = write('README.md', fenced({ servers: {
    custom: { command: 'inert-runner', args: ['inert-package'] },
    container: { command: 'docker', args: ['run', '--rm', '-i', 'example/fixture:1.2.3'] },
  } }));
  const server = write('server.json', { packages: [
    { registryType: 'example', runtimeHint: 'inert-runner', identifier: 'inert-package' },
    { registryType: 'oci', identifier: 'example/fixture', version: '1.2.3' },
  ] });
  assert.equal(run(config, server).status, 0);
});

test('malformed and oversized inputs are redacted and cannot pass', (t) => {
  const write = writer(t);
  const malformed = run(write('private-file.md', '~~~json\nPRIVATE_INPUT\n~~~\n'), manifest);
  assert.equal(malformed.status, 1);
  assert.deepEqual(JSON.parse(malformed.stdout).findings[0], { code: 'INVALID_JSON_BLOCK', line: 1 });
  assert.doesNotMatch(malformed.stdout, /PRIVATE_INPUT|private-file/);
  const invalidConfig = run(write('bad.md', fenced({ mcpServers: { a: { command: 'npx', env: null } } })), manifest);
  assert.equal(JSON.parse(invalidConfig.stdout).findings[0].code, 'INVALID_CLIENT_CONFIG');
  for (const value of [Buffer.from([0xff]), ' '.repeat(256 * 1024 + 1), 'not-JSON']) {
    const result = run(fixture('matching.md'), write('private-manifest.json', value));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_INPUT: expected bounded local README and server manifest fixtures\n');
  }
});
