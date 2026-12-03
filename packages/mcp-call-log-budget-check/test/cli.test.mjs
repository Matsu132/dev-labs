import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const fixture=name=>fileURLToPath(new URL('../examples/'+name,import.meta.url));
const samplePolicy={global:{maxDurationMs:100,maxErrorRateBps:2500,minCalls:4}};

function actual(args,exit,summaries,findings){
  const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify({summaries,findings})+'\n');
}

function withFixture(log,policy,run){
  const directory=mkdtempSync(join(tmpdir(),'call-budget-'));
  try{
    const logPath=join(directory,'private-call-log.jsonl'), policyPath=join(directory,'private-policy.json');
    writeFileSync(logPath,typeof log==='string'?log:log.map(row=>JSON.stringify(row)).join('\n')+'\n');
    writeFileSync(policyPath,JSON.stringify(policy));
    run([logPath,policyPath]);
  }finally{rmSync(directory,{recursive:true,force:true});}
}

test('boundary fixtures pass at budget and report both breaches one call over',()=>{
  actual([fixture('exact.jsonl'),fixture('policy.json')],0,[
    {tool:'sample-search',count:4,errors:1,errorRate:.25,meanDurationMs:72.5,maxDurationMs:100,p95DurationMs:100},
  ],[]);
  actual([fixture('one-call-over.jsonl'),fixture('policy.json')],1,[
    {tool:'sample-search',count:5,errors:2,errorRate:.4,meanDurationMs:78.2,maxDurationMs:101,p95DurationMs:101},
  ],[
    {code:'DURATION_BUDGET_EXCEEDED',tool:'sample-search',p95DurationMs:101,maxDurationMs:100},
    {code:'ERROR_RATE_BUDGET_EXCEEDED',tool:'sample-search',errors:2,count:5,maxErrorRateBps:2500},
  ]);
});

test('nearest-rank p95 is deterministic independently of input order and differs from max',()=>{
  const rows=Array.from({length:20},(_,index)=>({tool:'sample',durationMs:20-index,outcome:'success'}));
  withFixture(rows,{global:{maxDurationMs:19,maxErrorRateBps:0,minCalls:20}},args=>actual(args,0,[
    {tool:'sample',count:20,errors:0,errorRate:0,meanDurationMs:10.5,maxDurationMs:20,p95DurationMs:19},
  ],[]));
});

test('includes the cutoff time, applies per-tool limits, and reports insufficient data',()=>{
  const rows=[
    {tool:'alpha',durationMs:900,outcome:'error',timestamp:'2026-01-01T23:59:59Z'},
    {tool:'alpha',durationMs:4,outcome:'success',timestamp:'2026-01-02T00:00:00Z'},
    {tool:'alpha',durationMs:7,outcome:'success',timestamp:'2026-01-02T00:00:00.100Z'},
    {tool:'beta',durationMs:101,outcome:'error',timestamp:'2026-01-02T00:00:00.100Z'},
  ];
  const policy={...samplePolicy,since:'2026-01-02',byTool:{alpha:{maxDurationMs:7,maxErrorRateBps:0,minCalls:2}}};
  withFixture(rows,policy,args=>actual(args,0,[
    {tool:'alpha',count:2,errors:0,errorRate:0,meanDurationMs:5.5,maxDurationMs:7,p95DurationMs:7},
    {tool:'beta',count:1,errors:1,errorRate:1,meanDurationMs:101,maxDurationMs:101,p95DurationMs:101},
  ],[{code:'INSUFFICIENT_DATA',tool:'beta',count:1,minCalls:4}]));
});

test('rejects malformed or payload-bearing log rows by line only, without partial summaries',()=>{
  const bad='{"tool":"sample","durationMs":1,"outcome":"success"}\r\n'+
    '{"tool":"sample","durationMs":1,"outcome":"success","result":"not copied"}\r\n{\r\n';
  withFixture(bad,samplePolicy,args=>actual(args,2,[],[
    {code:'INVALID_LOG_LINE',line:2},{code:'INVALID_LOG_LINE',line:3},
  ]));
  withFixture([{tool:'sample',durationMs:1,outcome:'success'}],{...samplePolicy,since:'2026-01-02'},args=>
    actual(args,2,[],[{code:'INVALID_LOG_LINE',line:1}]));
});

test('rejects absent or malformed policy, invalid input arguments, and an oversized log',()=>{
  actual([],2,[],[{code:'INVALID_INPUT'}]);
  withFixture([{tool:'sample',durationMs:1,outcome:'success'}],{...samplePolicy,since:'2026-02-30'},args=>
    actual(args,2,[],[{code:'INVALID_POLICY'}]));
  withFixture(' '.repeat(4*1024*1024+1),samplePolicy,args=>actual(args,2,[],[{code:'INVALID_LOG'}]));
});
