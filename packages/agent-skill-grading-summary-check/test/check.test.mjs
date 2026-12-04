import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = name => fileURLToPath(new URL('../examples/' + name + '.json', import.meta.url));
function run(...args) {
  const p = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 5000 });
  assert.equal(p.stderr, '');
  assert.doesNotMatch(p.stdout, /synthetic|private-name|ignored-evidence/u);
  return { status: p.status, ...JSON.parse(p.stdout) };
}
function save(t, value) {
  const d = mkdtempSync(join(tmpdir(), 'skill-grade-'));
  t.after(() => rmSync(d, { force: true, recursive: true }));
  const p = join(d, 'private-name.json');
  writeFileSync(p, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
  return p;
}

test('valid mixed result agrees despite rounded rate and redacts other data', () => {
  assert.deepEqual(run(example('valid')), {
    status: 0, computed: { passed: 2, failed: 1, total: 3 }, coverage: 'present', findings: [],
  });
});

test('distinguishes a count disagreement from summary internal arithmetic', () => {
  const r = run(example('invalid'));
  assert.equal(r.status, 1);
  assert.deepEqual(r.findings, [
    { code: 'SUMMARY_COUNT_MISMATCH', field: 'passed' },
    { code: 'SUMMARY_ARITHMETIC_MISMATCH' },
  ]);
});

test('explicit empty grading is distinguished from missing or invalid fields', t => {
  assert.deepEqual(run(save(t, {expectations:[],summary:{passed:0,failed:0,total:0}})), {
    status: 0, computed: {passed:0,failed:0,total:0}, coverage: 'empty', findings: [],
  });
  assert.deepEqual(run(save(t, {})), {
    status: 1, computed: null, coverage:'incomplete',
    findings: [{code:'EXPECTATIONS_MISSING'},{code:'SUMMARY_MISSING'}],
  });
  const r = run(save(t, {expectations:[{text:'private-name'},{passed:'true'}],summary:{passed:5,failed:-1}}));
  assert.equal(r.computed, null);
  assert.deepEqual(r.findings, [
    {code:'INVALID_EXPECTATION_RESULT',row:1},{code:'INVALID_EXPECTATION_RESULT',row:2},
    {code:'INVALID_SUMMARY_COUNT',field:'failed'},{code:'SUMMARY_COUNT_MISSING',field:'total'},
  ]);
});

test('counts must be safe integers and fixture reads are bounded', t => {
  const x = run(save(t,{expectations:[{passed:true}],summary:{passed:1,failed:0,total:9007199254740992},evidence:'ignored-evidence'}));
  assert.deepEqual(x.findings,[{code:'INVALID_SUMMARY_COUNT',field:'total'}]);
  assert.deepEqual(run(save(t,'{')), {status:2,findings:[{code:'INVALID_JSON'}]});
  assert.deepEqual(run(save(t,Buffer.alloc(256*1024+1))), {status:2,findings:[{code:'INPUT_TOO_LARGE'}]});
  assert.deepEqual(run('missing-private-name'), {status:2,findings:[{code:'INPUT_UNREADABLE'}]});
});
