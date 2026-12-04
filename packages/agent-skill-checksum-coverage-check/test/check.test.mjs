import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = fileURLToPath(new URL('../fixtures/sample.json', import.meta.url));
function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}
function custom(t, data) {
  const dir = mkdtempSync(join(tmpdir(), 'skill-checksum-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
const input = () => JSON.parse(readFileSync(example));
test('checks GNU binary/text separators and exact names, not digests', () => {
  const result = run(example);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), { schemaVersion: 1, statuses:['covered','covered','out-of-scope'],
    lines:['covered','covered'],findings:[] });
  assert.doesNotMatch(result.stdout, /sample|bundle|notes|checksum-list|0{64}|A{64}/);
});
test('missing, duplicate, extra, malformed and excluded rows have different outcomes', (t) => {
  const data = input();
  const line = (name) => 'a'.repeat(64)+'  '+name;
  data.checksumLines = [line('sample.bundle'),line('sample.bundle'),line('other.txt'),
    'oops',line('checksum-list.txt'),line('nested/sample.bundle'),'SHA256 (sample.bundle) = '+ 'a'.repeat(64)];
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), {
    schemaVersion:1,statuses:['covered','missing','out-of-scope'],
    lines:['covered','duplicate','extra','malformed','out-of-scope','out-of-scope','out-of-scope'],
    findings:[{code:'duplicate-checksum-record',lineIndex:1,firstLineIndex:0},
      {code:'extra-checksum-record',lineIndex:2},{code:'malformed-checksum-record',lineIndex:3},
      {code:'missing-checksum-record',assetIndex:1}],
  });
});
test('wrong separators, hex size, case mismatches and terminators are not accepted as coverage', (t) => {
  const data = input();
  data.assets = [data.assets[0]];
  data.checksumLines = ['b'.repeat(64)+'  SAMPLE.bundle','b'.repeat(63)+'  sample.bundle',
    'b'.repeat(64)+' sample.bundle','b'.repeat(64)+'  sample.bundle\n'];
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).lines,['extra','malformed','malformed','malformed']);
  assert.deepEqual(JSON.parse(result.stdout).statuses,['missing']);
});
test('invalid inventory, oversized metadata and value-shaped extra fields fail closed', (t) => {
  const data = input();
  for (const result of [run(), custom(t, {...data, assets:[{name:'sample/asset',inScope:true}]}),
    custom(t, {...data, assets:[data.assets[0],data.assets[0]]}),
    custom(t, {...data, checksumLines:['a'.repeat(513)]}),
    custom(t, {...data, archive:'sample.zip'}),custom(t, Buffer.alloc(128 * 1024 + 1, 32))]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
