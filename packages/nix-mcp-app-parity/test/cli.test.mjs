import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../index.mjs', import.meta.url));
const example = JSON.parse(readFileSync(new URL('../example.json', import.meta.url), 'utf8'));
function run(t, input) {
  const dir = mkdtempSync(join(tmpdir(), 'nix-app-parity-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fixture = join(dir, 'fixture.json');
  writeFileSync(fixture, typeof input === 'string' ? input : JSON.stringify(input));
  const r = spawnSync(process.execPath, [cli, fixture], { encoding: 'utf8', timeout: 5_000 });
  assert.ifError(r.error);
  assert.equal(r.stderr, '');
  return [r.status, JSON.parse(r.stdout)];
}
const expected = (codes) => ({ results: codes.map((code, index) => ({ index, code })) });

test('mixed routes distinguish matches, fallback, another system and absence', (t) => {
  assert.deepEqual(run(t, example), [1, expected(['NAMED_APP_MATCH', 'DEFAULT_APP_MATCH',
    'UNSUPPORTED_PACKAGE_FALLBACK', 'APP_ON_OTHER_SYSTEM_ONLY', 'UNSUPPORTED_PACKAGE_FALLBACK', 'APP_MISSING'])]);
});
test('all matched routes succeed; app wins over same-system fallback', (t) => {
  const f = structuredClone(example);
  f.launchTable = f.launchTable.slice(0, 2);
  f.outputs.packages['x86_64-linux'] = ['memo', 'default'];
  assert.deepEqual(run(t, f), [0, expected(['NAMED_APP_MATCH', 'DEFAULT_APP_MATCH'])]);
});
test('legacy evidence is applicable only to named lookup', (t) => {
  const f = { outputs: { apps: {}, legacyPackages: { 'x86_64-linux': ['default'] } },
    launchTable: [{ system: 'x86_64-linux', route: 'default' }, { system: 'x86_64-linux', route: 'named', name: 'default' }] };
  assert.deepEqual(run(t, f), [1, expected(['APP_MISSING', 'UNSUPPORTED_PACKAGE_FALLBACK'])]);
});
test('missing or invalid saved inventory fails without echoing input', (t) => {
  const f = structuredClone(example);
  f.outputs.apps['x86_64-linux'].push('memo');
  assert.deepEqual(run(t, f), [2, { code: 'INVALID_INPUT' }]);
  assert.deepEqual(run(t, '{'), [2, { code: 'INVALID_INPUT' }]);
});
