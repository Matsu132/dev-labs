import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = n => fileURLToPath(new URL('../examples/' + n + '.json', import.meta.url));
function run(...args) {
  const p = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 5000 });
  assert.equal(p.stderr, '');
  assert.doesNotMatch(p.stdout, /猫|🐾|PRIVATE|unread-fixture/u);
  return { status:p.status, ...JSON.parse(p.stdout) };
}
function save(t,v) {
  const d = mkdtempSync(join(tmpdir(),'skill-catalog-bytes-'));
  t.after(() => rmSync(d, {force:true,recursive:true}));
  const p = join(d,'unread-fixture.json');
  writeFileSync(p, typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v));
  return p;
}

test('measures Japanese, ASCII and astral characters with exact first boundary', () => {
  assert.deepEqual(run(example('mixed')), {
    status:1,budgetBytes:9,totalBytes:13,firstAtOrOver:2,firstOver:3,rows:[
      {row:1,nameBytes:1,descriptionBytes:3,bytes:4,cumulativeBytes:4},
      {row:2,nameBytes:2,descriptionBytes:3,bytes:5,cumulativeBytes:9},
      {row:3,nameBytes:0,descriptionBytes:4,bytes:4,cumulativeBytes:13},
    ],findings:[{code:'CATALOG_BUDGET_EXCEEDED',row:3}],
  });
});

test('exact-limit is permitted and zero budget with no rows has no position', t => {
  assert.deepEqual(run(example('empty')), {
    status:0,budgetBytes:0,totalBytes:0,firstAtOrOver:null,firstOver:null,rows:[],findings:[],
  });
  const r = run(save(t, {budgetBytes:3,catalog:[{name:'',description:'猫'}]}));
  assert.equal(r.status,0);
  assert.equal(r.firstAtOrOver,1);
  assert.equal(r.firstOver,null);
  const zero = run(save(t,{budgetBytes:0,catalog:[{name:'',description:''},{name:'',description:'x'}]}));
  assert.equal(zero.firstAtOrOver,1);
  assert.equal(zero.firstOver,2);
});

test('counts decoded values without JSON syntax, line endings or extra metadata', t => {
  const r = run(save(t, '{"budgetBytes":6,"catalog":[{"name":"x","description":"\\u732b\\n\\t","unmeasured":"PRIVATE"}]}'));
  assert.equal(r.status,0);
  assert.equal(r.totalBytes,6);
});

test('invalid Unicode strings or rows do not emit partial figures', t => {
  const p = save(t, {budgetBytes:3,catalog:[{name:'ok',description:'PRIVATE'},{name:'unknown',description:'\uD800'}]});
  assert.deepEqual(run(p), {status:2,findings:[{code:'INVALID_ROW',row:2}]});
  assert.deepEqual(run(save(t,{budgetBytes:-1,catalog:[]})), {status:2,findings:[{code:'INVALID_FIXTURE'}]});
  assert.deepEqual(run(save(t,Buffer.alloc(256*1024+1))), {status:2,findings:[{code:'INPUT_TOO_LARGE'}]});
  assert.deepEqual(run(save(t,'{')), {status:2,findings:[{code:'INVALID_JSON'}]});
});
