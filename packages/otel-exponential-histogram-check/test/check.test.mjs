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
  const dir = mkdtempSync(join(tmpdir(), 'otel-exponential-histogram-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
const input = () => JSON.parse(readFileSync(example));
test('negative-only, zero-only and empty produce distinct population categories', () => {
  const result = run(example);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), { schemaVersion:1,
    points:[{population:'negative-only'},{population:'zero-only'},{population:'empty'}],findings:[] });
  assert.doesNotMatch(result.stdout,/900719925474099/);
});
test('detects count mismatch beyond JS safe integers and suppresses derived population', (t) => {
  const data = input();
  data.points[0].count = '9007199254740992';
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings,[{code:'count-mismatch',pointIndex:0}]);
  assert.deepEqual(JSON.parse(result.stdout).points[0],{population:'indeterminate'});
});
test('allows both sides, bounds implied bucket indexes and rejects overlarge sums without wrapping', (t) => {
  const max = '18446744073709551615';
  const result = custom(t, {schemaVersion:1,points:[
    {scale:0,count:3,zeroCount:1,positive:{offset:2,bucketCounts:[1]},negative:{offset:-2,bucketCounts:[1]}},
    {scale:0,count:max,zeroCount:1,positive:{offset:2147483647,bucketCounts:[max,0]}},
  ]});
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).points,[{population:'mixed'},{population:'indeterminate'}]);
  assert.deepEqual(JSON.parse(result.stdout).findings,[
    {code:'bucket-index-outside-profile',pointIndex:1,side:'positive'},{code:'count-mismatch',pointIndex:1},
  ]);
});
test('requires bounded synthetically normalized input and exact valid integer encodings', (t) => {
  for (const point of [{scale:0,count:0,zeroCount:-1},{scale:0,count:'01',zeroCount:0},
    {scale:0,count:'1\n',zeroCount:0},{scale:0,count:'18446744073709551616',zeroCount:0},
    {scale:0,count:9007199254740992,zeroCount:0},{scale:0,count:0,zeroCount:0,positive:{offset:1.5,bucketCounts:[]}},
    {scale:2147483648,count:0,zeroCount:0},{scale:0,count:0,zeroCount:0,positive:{offset:0,bucketCounts:Array(513).fill(0)}}]) {
    const result = custom(t,{schemaVersion:1,points:[point]});
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.equal(result.stderr,'invalid-metadata-input\n');
  }
});
