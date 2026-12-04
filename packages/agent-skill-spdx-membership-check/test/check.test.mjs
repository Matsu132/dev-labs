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
  const dir = mkdtempSync(join(tmpdir(), 'skill-spdx-membership-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'input.json');
  writeFileSync(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
const input = () => JSON.parse(readFileSync(example));
test('omitted filesAnalyzed defaults to true and counts only direct files', () => {
  const result = run(example);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), {schemaVersion:1,status:'compared',observedFileCount:1,expectedFileCount:1,findings:[]});
  assert.doesNotMatch(result.stdout, /SPDXRef|Synthetic|Notes/u);
});
test('an explicitly unanalyzed package is excluded, not an incomplete inventory', (t) => {
  const data = input();
  data.packages[0].filesAnalyzed = false;
  data.directMembers = [];
  const result = custom(t, data);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), {schemaVersion:1,status:'not-analyzed',findings:[]});
});
test('unknown references differ from a known file missing as a direct member', (t) => {
  const data = input();
  data.directMembers.push({packageId:data.selectedPackageId,memberId:'SPDXRef-Unknown'});
  data.expectedFileIds.push('SPDXRef-Notes','SPDXRef-Unknown');
  const result = custom(t, data);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    {code:'member-reference-not-found',memberIndex:3},
    {code:'expected-direct-file-missing',expectedIndex:1},
    {code:'expected-file-reference-not-found',expectedIndex:2},
  ]);
  const missing = custom(t, {...data,selectedPackageId:'SPDXRef-None'});
  assert.equal(missing.status, 1);
  assert.deepEqual(JSON.parse(missing.stdout).findings,[{code:'selected-package-not-found'}]);
});
test('raw SPDX records, mixed ID types and file/package collisions are rejected', (t) => {
  const data = input();
  for (const result of [run(), custom(t, {spdxVersion:'SPDX-2.3'}),
    custom(t, {...data,fileIds:[data.selectedPackageId]}), custom(t, {...data,fileIds:[42]}),
    custom(t, Buffer.alloc(128 * 1024 + 1, 32))]) {
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'invalid-metadata-input\n');
  }
});
