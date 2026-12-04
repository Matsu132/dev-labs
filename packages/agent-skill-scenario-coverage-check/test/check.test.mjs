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
  assert.doesNotMatch(p.stdout, /private-prompt|ignored-evidence|extra-tag|boundary|ordinary|999|unread-fixture/u);
  return { status: p.status, ...JSON.parse(p.stdout) };
}
function save(t,v) {
  const d = mkdtempSync(join(tmpdir(),'skill-tags-'));
  t.after(() => rmSync(d, {force:true,recursive:true}));
  const p = join(d,'unread-fixture.json');
  writeFileSync(p, typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v));
  return p;
}

test('valid authored coverage finds both expected tags without parsing prompt text', () => {
  assert.deepEqual(run(example('evals'),example('valid')), {status:0,expected:2,covered:2,findings:[]});
});

test('orphan and ambiguous mapping cannot satisfy coverage; report duplicates and gaps separately', () => {
  assert.deepEqual(run(example('evals'),example('broken')), {status:1,expected:2,covered:1,findings:[
    {code:'DUPLICATE_EXPECTED_TAG',expectedRow:2,firstExpectedRow:1},
    {code:'DUPLICATE_CASE_TAG',manifestRow:1,tag:2},
    {code:'DUPLICATE_CASE_MAPPING',manifestRow:3,firstManifestRow:2},
    {code:'ORPHAN_CASE_ID',manifestRow:4},
    {code:'EXPECTED_TAG_UNCOVERED',expectedRow:1},
  ]});
});

test('duplicate eval IDs and malformed entries are reported without inventing tags', t => {
  const evals = save(t,{evals:[{id:10},{id:10},{id:'10'}]});
  const tags = save(t,{expectedTags:['edge','bad tag'],caseTags:[{id:10,tags:['edge',null]}]});
  const r=run(evals,tags);
  assert.equal(r.covered,0);
  assert.deepEqual(r.findings,[
    {code:'DUPLICATE_EVAL_ID',evalRow:2,firstEvalRow:1},
    {code:'INVALID_EVAL_ID',evalRow:3},
    {code:'INVALID_EXPECTED_TAG',expectedRow:2},
    {code:'AMBIGUOUS_CASE_ID',manifestRow:1},
    {code:'INVALID_CASE_TAG',manifestRow:1,tag:2},
    {code:'EXPECTED_TAG_UNCOVERED',expectedRow:1},
  ]);
});

test('invalid arguments, oversized files and missing collections have redacted errors', t => {
  assert.deepEqual(run(),{status:2,findings:[{code:'INVALID_USAGE'}]});
  assert.deepEqual(run(save(t,'{'), example('valid')),{status:2,findings:[{code:'INVALID_JSON',input:'evals'}]});
  assert.deepEqual(run(example('evals'),save(t,Buffer.alloc(256*1024+1))),{status:2,findings:[{code:'INPUT_TOO_LARGE',input:'manifest'}]});
  assert.deepEqual(run(example('evals'),save(t,{})),{status:2,findings:[{code:'INVALID_TAG_MANIFEST',input:'manifest'}]});
});
