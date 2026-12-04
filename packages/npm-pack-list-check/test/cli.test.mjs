import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const pack = paths => [{files: paths.map(path => ({path, size: 1}))}];
const contract = {required: ['README.md', 'dist/cli.mjs'], optional: ['LICENSE'], forbidden: ['draft.txt']};

function fixture(t, report, expected = contract) {
  const dir = mkdtempSync(join(tmpdir(), 'npm-pack-list-test-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const reportPath = join(dir, 'pack.json');
  const contractPath = join(dir, 'contract.json');
  writeFileSync(reportPath, JSON.stringify(report));
  writeFileSync(contractPath, JSON.stringify(expected));
  return {dir, reportPath, contractPath};
}
function invoke(reportPath, contractPath) {
  const r = spawnSync(process.execPath, [cli, reportPath, contractPath], {encoding: 'utf8'});
  assert.equal(r.stderr, '');
  return {status: r.status, ...JSON.parse(r.stdout)};
}

test('reports clean when required files are present and optional files vary', t => {
  for (const paths of [['README.md', 'dist/cli.mjs'], ['LICENSE', 'dist/cli.mjs', 'README.md']]) {
    const f = fixture(t, pack(paths));
    assert.deepEqual(invoke(f.reportPath, f.contractPath), {status: 0, findings: []});
  }
});
test('reports deterministic missing, repeated, forbidden and unexpected file indexes', t => {
  const f = fixture(t, pack(['README.md', 'README.md', 'draft.txt', 'other.txt']));
  assert.deepEqual(invoke(f.reportPath, f.contractPath), {status: 1, findings: [
    {code: 'DUPLICATE_PACK_PATH', index: 1, firstIndex: 0},
    {code: 'FORBIDDEN_PACK_PATH', index: 2, contractIndex: 0},
    {code: 'UNEXPECTED_PACK_PATH', index: 3},
    {code: 'MISSING_REQUIRED_PATH', contractIndex: 1}
  ]});
});
test('invalid report shape and invalid literal paths do not pass', t => {
  const multiple = fixture(t, [...pack([]), ...pack([])]);
  assert.deepEqual(invoke(multiple.reportPath, multiple.contractPath), {status: 2, code: 'INVALID_SHAPE'});
  for (const path of ['./README.md', 'dist//index.js', '/README.md', 'dist/../README.md', 'a\\b.txt', 'x'.repeat(513)]) {
    const f = fixture(t, pack([path]));
    assert.deepEqual(invoke(f.reportPath, f.contractPath), {status: 2, code: 'INVALID_PACK_PATH', index: 0});
  }
});
test('ambiguous and malformed contract entries return input errors', t => {
  const overlap = fixture(t, pack([]), {required: ['README.md'], forbidden: ['README.md']});
  assert.deepEqual(invoke(overlap.reportPath, overlap.contractPath), {status: 2, code: 'DUPLICATE_CONTRACT_PATH', group: 'forbidden', index: 0});
  const invalid = fixture(t, pack([]), {required: [], optional: null});
  assert.deepEqual(invoke(invalid.reportPath, invalid.contractPath), {status: 2, code: 'INVALID_CONTRACT_LIST', group: 'optional'});
});
test('handles exact byte boundary, malformed UTF-8 and symlinks safely', t => {
  const packJson = JSON.stringify(pack([]));
  const f = fixture(t, pack([]), {required: []});
  const result = () => invoke(f.reportPath, f.contractPath);
  writeFileSync(f.reportPath, packJson.padEnd(1024 * 1024));
  assert.deepEqual(result(), {status: 0, findings: []});
  writeFileSync(f.reportPath, packJson.padEnd(1024 * 1024 + 1));
  assert.deepEqual(result(), {status: 2, code: 'INVALID_INPUT'});
  writeFileSync(f.reportPath, Buffer.from([0xff]));
  assert.deepEqual(result(), {status: 2, code: 'INVALID_INPUT'});
  if (process.platform !== 'win32') {
    const link = join(f.dir, 'link');
    symlinkSync(f.contractPath, link);
    assert.deepEqual(invoke(link, f.contractPath), {status: 2, code: 'INVALID_INPUT'});
  }
});
