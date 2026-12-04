import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
function run(...args) {
  const p = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 5000 });
  assert.equal(p.stderr, '');
  return { status: p.status, ...JSON.parse(p.stdout), stdout: p.stdout };
}
const fixture = name => fileURLToPath(new URL('../examples/' + name + '.json', import.meta.url));
function materialise(t, value) {
  const d = mkdtempSync(join(tmpdir(), 'workspace-imports-'));
  t.after(() => rmSync(d, { force: true, recursive: true }));
  const target = join(d, 'private-file.json');
  writeFileSync(target, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
  return target;
}

test('checks runtime declaration fields while ignoring self, external, and non-bare imports', () => {
  const r = run(fixture('clean'));
  assert.equal(r.status, 0);
  assert.deepEqual(r.findings, []);
});

test('distinguishes undeclared and dev-only scoped subpaths using ordinal diagnostics', () => {
  const r = run(fixture('drift'));
  assert.equal(r.status, 1);
  assert.deepEqual(r.findings, [
    { code: 'WORKSPACE_IMPORT_UNDECLARED', importIndex: 1, packageIndex: 1, targetPackageIndex: 2 },
    { code: 'WORKSPACE_IMPORT_DEV_ONLY', importIndex: 2, packageIndex: 1, targetPackageIndex: 3 },
  ]);
  assert.doesNotMatch(r.stdout, /@toy|sample|workspace:\*/u);
});

test('duplicate names fail before import validation with stable ordered indexes', t => {
  const r = run(materialise(t, { packages: [{name:'same'}, {name:'other'}, {name:'same'}], imports: [] }));
  assert.equal(r.status, 2);
  assert.deepEqual(r.findings, [{ code: 'DUPLICATE_PACKAGE_NAME', packageIndices: [1, 3] }]);
  assert.doesNotMatch(r.stdout, /same|private-file/u);
});

test('invalid records, malformed input and missing paths fail without partial conclusions', t => {
  for (const [value, expected] of [
    ['{', {code:'INVALID_JSON'}],
    [Buffer.alloc(1024 * 1024 + 1), {code:'INPUT_TOO_LARGE'}],
    [{packages:[{name:'a', dependencies:null}], imports:[]}, {code:'INVALID_DEPENDENCY_MAP', packageIndex:1, field:'dependencies'}],
    [{packages:[{name:'a'}], imports:[{from:'b',specifier:'a'}]}, {code:'UNKNOWN_IMPORT_SOURCE', importIndex:1}],
    [{packages:[{name:'a'},{name:'b'}], imports:[{from:'a',specifier:'b'},{from:'a',specifier:'b/../private'}]}, {code:'INVALID_IMPORT_SPECIFIER', importIndex:2}],
  ]) {
    const r = run(materialise(t, value));
    assert.equal(r.status, 2);
    assert.deepEqual(r.findings, [expected]);
  }
  assert.deepEqual(run('missing-private-file').findings, [{code:'INPUT_UNREADABLE'}]);
  assert.deepEqual(run().findings, [{code:'INVALID_USAGE'}]);
});
