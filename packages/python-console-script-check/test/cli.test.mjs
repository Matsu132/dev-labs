import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const table = '[project.scripts]\n';
const group = '[console_scripts]\n';
const project = table + 'Sample = "example_pkg.cli:main"\n';
const wheel = group + 'Sample = example_pkg.cli : main [extra1, extra2]\n';

function fixture(t, p = project, w = wheel) {
  const dir = mkdtempSync(join(tmpdir(), 'py-console-test-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const a = join(dir, 'p.toml');
  const b = join(dir, 'entry_points.txt');
  writeFileSync(a, p);
  writeFileSync(b, w);
  return {dir, a, b};
}
function run(f, ...args) {
  const r = spawnSync(process.execPath, [cli, f.a, f.b, ...args], {encoding: 'utf8'});
  assert.equal(r.stderr, '');
  return {status: r.status, ...JSON.parse(r.stdout)};
}

test('accepts wheel whitespace, historical extras and unrelated groups', t => {
  const f = fixture(t, project + "'tool.name' = 'example_pkg:other' # note\n",
    '[pytest11]\nplugin = example_pkg\n' + wheel + 'tool.name=example_pkg:other\r\n[gui_scripts]\nSample=example_pkg:window\n');
  assert.deepEqual(run(f, 'Sample'), {status: 0, findings: []});
  assert.deepEqual(run(f, 'sample'), {status: 1, findings: [{code:'EXPECTED_LAUNCHER_MISSING'}]});
});
test('detects missing, changed, undeclared and case-exact names with indexed redacted output', t => {
  const f = fixture(t, project + 'Other = "example_pkg:main"\n', group + 'Sample = example_pkg:changed\nother = example_pkg:main\n');
  assert.deepEqual(run(f), {status: 1, findings: [
    {code:'SCRIPT_TARGET_CHANGED', projectLine:2, wheelLine:2},
    {code:'MISSING_PACKAGED_SCRIPT', projectLine:3},
    {code:'UNDECLARED_PACKAGED_SCRIPT', wheelLine:3}
  ]});
});
test('detects duplicates in both sources without conflating wheel groups', t => {
  const f = fixture(t, project + 'Sample = "example_pkg.cli:main"\n',
    wheel + 'Sample = example_pkg.cli:main\n[gui_scripts]\nSample = example_pkg:window\n');
  assert.deepEqual(run(f), {status: 1, findings: [
    {code:'DUPLICATE_PROJECT_SCRIPT', line:3, firstLine:2},
    {code:'DUPLICATE_WHEEL_SCRIPT', line:3, firstLine:2}
  ]});
});
test('empty group fails only if a script is expected and invalid inputs are not clean', t => {
  const empty = fixture(t, table, '[gui_scripts]\nsample=example_pkg:main\n');
  assert.deepEqual(run(empty), {status: 0, findings: []});
  assert.deepEqual(run(empty,'sample'), {status: 1, findings: [{code:'EXPECTED_LAUNCHER_MISSING'}]});
  assert.deepEqual(run(empty,'a b'), {status: 2, code: 'INVALID_EXPECTED_LAUNCHER'});
  assert.deepEqual(run(fixture(t, table + 'a.b="example_pkg:main"\n')), {status: 2, code:'INVALID_PROJECT_LINE', line:2});
  assert.deepEqual(run(fixture(t, project, '[console_scripts\nsample=example_pkg:main')), {status: 2, code:'INVALID_WHEEL_LINE', line:1});
  assert.deepEqual(run(fixture(t, project, group + 'Sample: example_pkg:main\n')), {status: 2, code:'INVALID_WHEEL_LINE', line:2});
});
test('rejects oversized, invalid UTF-8, excessive lines and symlink input', t => {
  const f = fixture(t);
  writeFileSync(f.b, 'x'.repeat(65537));
  assert.deepEqual(run(f), {status: 2, code: 'INVALID_INPUT'});
  writeFileSync(f.b, Buffer.from([0xff]));
  assert.deepEqual(run(f), {status: 2, code: 'INVALID_INPUT'});
  writeFileSync(f.b, '\n'.repeat(2049));
  assert.deepEqual(run(f), {status: 2, code: 'WHEEL_LINE_LIMIT'});
  if (process.platform !== 'win32') {
    const link = join(f.dir, 'alias');
    symlinkSync(f.a, link);
    assert.deepEqual(run({...f, b:link}), {status: 2, code: 'INVALID_INPUT'});
  }
});
