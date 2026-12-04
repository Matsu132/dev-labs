import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = name => fileURLToPath(new URL('../examples/' + name + '.jsonl', import.meta.url));
function run(...paths) {
  const r = spawnSync(process.execPath, [cli, ...paths], { encoding: 'utf8', timeout: 5000 });
  assert.equal(r.stderr, '');
  return { status: r.status, ...JSON.parse(r.stdout), stdout: r.stdout };
}

test('reports coordinates in argument and physical line order without names', () => {
  const a = run(example('first'), example('collision'));
  assert.equal(a.status, 1);
  assert.deepEqual(a.findings, [{ code: 'CROSS_LIST_NAME_COLLISION', positions: [
    { list: 1, line: 2 }, { list: 1, line: 4 }, { list: 2, line: 1 },
  ] }]);
  assert.doesNotMatch(a.stdout, /sample-repeat|examples/);
});

test('same-list repeats alone and empty lists are not cross-list collisions', () => {
  assert.deepEqual(run(example('first'), example('unique'), example('empty')).findings, []);
  assert.equal(run(example('first'), example('unique')).status, 0);
});

test('invalid input returns one safe diagnostic, not partial results', t => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-collision-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'PRIVATE-MARKER.jsonl');
  for (const [data, code] of [
    ['{\n', 'INVALID_JSON'],
    ['{"name":"Good"}\n', 'INVALID_RECORD'],
    ['{"name":"a","name":"b"}\n', 'INVALID_RECORD'],
    ['{"name":"a","description":"PRIVATE-MARKER"}\n', 'INVALID_RECORD'],
    [Buffer.from([255]), 'INVALID_UTF8'],
    [' '.repeat(128 * 1024 + 1), 'INPUT_TOO_LARGE'],
  ]) {
    writeFileSync(path, data);
    const a = run(example('first'), example('collision'), path);
    assert.equal(a.status, 2);
    assert.equal(a.findings.length, 1);
    assert.equal(a.findings[0].code, code);
    assert.equal(a.findings[0].list, 3);
    assert.doesNotMatch(a.stdout, /PRIVATE-MARKER/);
  }
});

test('rejects missing files, excess arguments, and excess records', t => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-collision-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'many.jsonl');
  assert.deepEqual(run(example('first'), path).findings, [{ code: 'INPUT_UNREADABLE', list: 2 }]);
  assert.deepEqual(run(...Array(9).fill(path)).findings, [{ code: 'INVALID_USAGE' }]);
  writeFileSync(path, '{"name":"bounded"}\n'.repeat(513));
  assert.deepEqual(run(example('first'), path).findings, [{ code: 'TOO_MANY_RECORDS', list: 2, line: 513 }]);
});
