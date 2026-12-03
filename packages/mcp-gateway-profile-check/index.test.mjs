import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

function run(profile, ...catalogs) {
  const dir = mkdtempSync(join(tmpdir(), 'gateway-check-'));
  try {
    const files = [profile, ...catalogs].map((value, index) => {
      const path = join(dir, String(index));
      writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
      return path;
    });
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('./index.ts', import.meta.url)), ...files], {encoding: 'utf8'});
    assert.equal(result.stderr, '');
    return [result.status, JSON.parse(result.stdout)];
  } finally { rmSync(dir, {recursive: true, force: true}); }
}
const row = (server, mode, allow = [], deny = []) => ({server, default: mode, allow, deny});
const cat = (server, ...tools) => ({server, tools: tools.map(name => ({name, description: 'not-printed'}))});
test('consistent deny-by-default profile', () => {
  assert.deepEqual(run({servers: [row('one', 'deny', ['read'], ['archive']), row('two', 'deny')]}, cat('one', 'read', 'archive'), cat('two', 'archive')), [0, {findings: []}]);
});
test('all four findings use stable identifiers and codes only', () => {
  assert.deepEqual(run({servers: [row('one', 'allow', ['absent'], ['archive']), row('two', 'deny', ['archive']), row('three', 'deny')]}, cat('one', 'archive'), cat('two', 'archive')), [1, {findings: [
    {code: 'allow-tool-missing', server: 'one', tool: 'absent'},
    {code: 'allow-deny-contradiction', server: 'one', tool: 'archive'},
    {code: 'unknown-profile-server', server: 'three'},
    {code: 'denied-tool-exposed-elsewhere', server: 'one', tool: 'archive', otherServer: 'two'}
  ]}]);
});
test('catalogs outside the profile do not count as exposed', () => {
  assert.deepEqual(run({servers: [row('one', 'deny', [], ['archive'])]}, cat('one', 'archive'), cat('unused', 'archive')), [0, {findings: []}]);
});
test('malformed later input and ambiguous duplicate identifiers fail without partial findings', () => {
  const p = {servers: [row('one', 'deny', ['missing'])]};
  assert.deepEqual(run(p, cat('one', 'read', 'read')), [2, {code: 'invalid-catalog'}]);
  assert.deepEqual(run(p, cat('one'), cat('one')), [2, {code: 'invalid-catalog'}]);
  assert.deepEqual(run({servers: [row('one', 'deny'), row('one', 'allow')]}, cat('one')), [2, {code: 'invalid-profile'}]);
  assert.deepEqual(run(p, cat('one'), '{private-marker'), [2, {code: 'invalid-file'}]);
});
test('byte cap accepts exact size and refuses one byte more', () => {
  const p = {servers: [row('one', 'deny')]};
  const c = JSON.stringify(cat('one')).padEnd(256 * 1024);
  assert.deepEqual(run(p, c), [0, {findings: []}]);
  assert.deepEqual(run(p, c + ' '), [2, {code: 'invalid-file'}]);
});
