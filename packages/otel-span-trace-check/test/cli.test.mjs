import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
const trace='000000000000000000000000000000aa';
const span=(id,extra={})=>({traceId:trace,spanId:id.toString(16).padStart(16,'0'),name:'private-span',
  startTimeUnixNano:'9007199254740993',endTimeUnixNano:'9007199254740994',...extra});
const check=(t,fixture)=>{
  const dir=mkdtempSync(join(tmpdir(),'otel-span-trace-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'private-trace.json');
  writeFileSync(path,typeof fixture==='string'?fixture:JSON.stringify(fixture));
  const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/private-|0000000000000000|900719925474099/);
  return {status:result.status,...JSON.parse(result.stdout)};
};

test('out-of-order valid containment, exact timestamp boundaries and correlation pass',t=>{
  const root=span(10,{attributes:{correlationId:'private-link'}});
  const child=span(11,{traceId:trace.toUpperCase(),parentSpanId:root.spanId.toUpperCase(),
    mcpToolCall:true,attributes:{correlationId:'private-link'}});
  assert.deepEqual(check(t,{spans:[child,root]}),{status:0,findings:[]});
});
test('parent IDs are trace-scoped and duplicate IDs only fail within a trace',t=>{
  const other='000000000000000000000000000000bb';
  const root=span(1,{traceId:other});
  assert.deepEqual(check(t,{spans:[root,span(2,{parentSpanId:root.spanId}),span(3),span(3),
    span(3,{traceId:other})]}),{status:1,findings:[
    {code:'MISSING_PARENT',row:1},{code:'DUPLICATE_SPAN',row:3},
  ]});
});
test('integer precision distinguishes reversed and not-contained intervals',t=>{
  const p=span(1);
  assert.deepEqual(check(t,{spans:[p,span(2,{parentSpanId:p.spanId,endTimeUnixNano:'9007199254740992'}),
    span(3,{parentSpanId:p.spanId,startTimeUnixNano:'9007199254740992'}),
    span(4,{parentSpanId:p.spanId,endTimeUnixNano:'9007199254740995'})]}),{status:1,findings:[
    {code:'END_BEFORE_START',row:1},{code:'OUTSIDE_PARENT_INTERVAL',row:2},{code:'OUTSIDE_PARENT_INTERVAL',row:3},
  ]});
});
test('correlation requires another distinct span in the same trace',t=>{
  const marker={mcpToolCall:true,attributes:{correlationId:'private-link'}};
  assert.deepEqual(check(t,{spans:[span(1,marker),span(1,marker),
    span(2,{traceId:'000000000000000000000000000000bb',attributes:marker.attributes}),span(3,{mcpToolCall:true})]}),
    {status:1,findings:[
      {code:'ORPHAN_TOOL_SPAN',row:0},{code:'DUPLICATE_SPAN',row:1},
      {code:'ORPHAN_TOOL_SPAN',row:1},{code:'ORPHAN_TOOL_SPAN',row:3},
    ]});
});
test('rejects malformed and oversize fixtures before reporting other findings',t=>{
  for(const fixture of ['{',' '.repeat(1024*1024+1),{spans:Array(2001).fill(span(1))}]){
    assert.deepEqual(check(t,fixture),{status:2,findings:[{code:'INVALID_FIXTURE',row:null}]});
  }
  for(const bad of [{spanId:'0000000000000000'},{endTimeUnixNano:2},{startTimeUnixNano:'18446744073709551616'},{attributes:{correlationId:2}}]){
    assert.deepEqual(check(t,{spans:[span(1),span(2,bad)]}),{status:2,findings:[{code:'INVALID_FIXTURE',row:1}]});
  }
});
