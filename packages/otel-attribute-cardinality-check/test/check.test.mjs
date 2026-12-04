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
  assert.doesNotMatch(p.stdout, /private-marker|extra-marker|synthetic|otel\.metric\.overflow|unread-fixture/u);
  return { status: p.status, ...JSON.parse(p.stdout) };
}
function save(t, data) {
  const d = mkdtempSync(join(tmpdir(), 'otel-cardinality-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const f = join(d, 'unread-fixture.json');
  writeFileSync(f, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return f;
}

test('accepts typed distinct sets, empty set and canonical overflow exactly at limit', () => {
  assert.deepEqual(run(example('valid')), {
    status: 0, observedRows: 4, ordinary: 3, overflow: true, total: 4, invalidPoints: 0,
    limit: 4, limitStatus: 'within-observed', findings: [],
  });
});

test('finds reordered equivalent sets, duplicate/malformed overflow, and a provable over-limit count', () => {
  const r = run(example('invalid'));
  assert.equal(r.status, 1);
  assert.equal(r.total, 2);
  assert.equal(r.limitStatus, 'over');
  assert.deepEqual(r.findings, [
    { code: 'DUPLICATE_ATTRIBUTE_SET', point: 2, firstPoint: 1 },
    { code: 'INVALID_OVERFLOW_MARKER', point: 4 },
    { code: 'DUPLICATE_OVERFLOW_POINT', point: 5, firstPoint: 3 },
    { code: 'OBSERVED_CARDINALITY_OVER_LIMIT' },
  ]);
});

test('disallows false/non-boolean marker, invalid exact integers, and duplicate keys', t => {
  const output = run(save(t, { limit: 4, points: [
    { attributes: [{key:'otel.metric.overflow',type:'bool',value:false}] },
    { attributes: [{key:'otel.metric.overflow',type:'string',value:'true'}] },
    { attributes: [{key:'a',type:'int',value:'9223372036854775808'}] },
    { attributes: [{key:'a',type:'int',value:'-9223372036854775808'},{key:'a',type:'bool',value:true}] },
  ] }));
  assert.equal(output.status, 1);
  assert.equal(output.limitStatus, 'indeterminate');
  assert.deepEqual(output.findings, [
    { code: 'INVALID_OVERFLOW_MARKER', point: 1 },
    { code: 'INVALID_OVERFLOW_MARKER', point: 2 },
    { code: 'INVALID_ATTRIBUTE_VALUE', point: 3, attribute: 1 },
    { code: 'DUPLICATE_ATTRIBUTE_KEY', point: 4, attribute: 2 },
  ]);
});

test('empty observations, malformed or oversized file, and invalid bounds', t => {
  assert.deepEqual(run(save(t,{limit:2,points:[]})), {
    status: 0, observedRows: 0, ordinary: 0, overflow: false, total: 0, invalidPoints: 0,
    limit: 2, limitStatus: 'within-observed', findings: [],
  });
  assert.deepEqual(run(save(t,'{')), {status:2,findings:[{code:'INVALID_JSON'}]});
  assert.deepEqual(run(save(t,Buffer.alloc(256*1024+1))), {status:2,findings:[{code:'INPUT_TOO_LARGE'}]});
  assert.deepEqual(run(save(t,{limit:0,points:[]})), {status:2,findings:[{code:'INVALID_FIXTURE'}]});
  assert.deepEqual(run('unread-fixture'), {status:2,findings:[{code:'INPUT_UNREADABLE'}]});
});
