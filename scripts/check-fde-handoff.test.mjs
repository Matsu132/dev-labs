import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli = fileURLToPath(new URL('./check-fde-handoff.mjs', import.meta.url));
const run = (input,args=['-']) => spawnSync(process.execPath,[cli,...args],{
  input,encoding:'utf8',timeout:5000,
});
const head = '1'.repeat(40);
const baseline = {
  headSha:head,reviewedSha:head,reviewEvidence:'synthetic-review-reference',
  acceptanceIds:['AC-1','AC-2'],
  qaResults:[
    {id:'AC-1',status:'passed',evidence:'synthetic-cli-test-reference'},
    {id:'AC-2',status:'passed',evidence:'synthetic-workflow-reference'},
  ],
};

function check(input,exit) {
  const result = run(JSON.stringify(input));
  assert.equal(result.error,undefined);
  assert.equal(result.status,exit,result.stderr);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout);
}
const names = result => result.findings.map(finding => finding.code);

test('accepts one documented passing result per criterion in any order', () => {
  assert.deepEqual(check({...baseline,qaResults:baseline.qaResults.toReversed()},0),{
    status:'complete',findings:[],
  });
});

test('reports stale reviewed head without including either SHA or evidence', () => {
  const result = check({...baseline,reviewedSha:'2'.repeat(40)},1);
  assert.deepEqual(result,{status:'findings',findings:[{code:'REVIEWED_SHA_MISMATCH',path:'$.reviewedSha'}]});
  assert.ok(!JSON.stringify(result).includes(head));
  assert.ok(!JSON.stringify(result).includes(baseline.reviewEvidence));
});

test('flags duplicate criterion and result IDs, unknown and missing results deterministically', () => {
  const result = check({
    ...baseline,acceptanceIds:['AC-1','AC-1','AC-2'],
    qaResults:[baseline.qaResults[0],baseline.qaResults[0],{id:'AC-3',status:'passed',evidence:'fixture'}],
  },1);
  assert.deepEqual(names(result),['DUPLICATE_ACCEPTANCE_ID','DUPLICATE_RESULT_ID','UNKNOWN_RESULT_ID','MISSING_QA_RESULT']);
});

test('flags missing evidence, nonpassing QA, and malformed SHA and result shapes', () => {
  const result = check({
    ...baseline,headSha:'short',reviewEvidence:' ',qaResults:[
      {id:'AC-1',status:'failed',evidence:'  '},'bad-shape',
    ],
  },1);
  assert.deepEqual(names(result),['INVALID_HEAD_SHA','MISSING_REVIEW_EVIDENCE','QA_NOT_PASSED',
    'MISSING_QA_EVIDENCE','INVALID_QA_RESULT','MISSING_QA_RESULT']);
});

test('flags invalid lists and records without reporting a complete handoff', () => {
  assert.deepEqual(names(check(null,1)),['INVALID_RECORD']);
  assert.deepEqual(names(check({...baseline,acceptanceIds:[],qaResults:{}},1)),
    ['INVALID_ACCEPTANCE_LIST','INVALID_RESULT_LIST']);
});

test('malformed, oversized, and unreadable input or invalid invocation return redacted exit 2', () => {
  for (const result of [run('{'),run(' '.repeat(256*1024+1)),
    run('',[cli+'.missing']),run('',['--unexpected'])]) {
    assert.equal(result.error,undefined);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    const report = JSON.parse(result.stderr);
    assert.equal(report.status,'invalid_input');
    assert.ok(['UNREADABLE_JSON','INVALID_ARGUMENTS'].includes(report.findings[0].code));
    assert.ok(!result.stderr.includes(cli));
  }
});
