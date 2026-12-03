import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const executable=fileURLToPath(new URL('../dist/compare.js',import.meta.url));
const edge=(from,to,kind='import',typeOnly=false)=>({from,to,kind,typeOnly});
const graph=edges=>({nodes:['a.ts','b.ts','c.ts'].map(id=>({id,symbols:[]})),edges,cycles:[],unresolved:[]});
function run(t,before,after){
  const dir=mkdtempSync(join(tmpdir(),'codegraph-compare-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const first=join(dir,'private-before.json'),second=join(dir,'private-after.json');
  writeFileSync(first,typeof before==='string'?before:JSON.stringify(before));
  writeFileSync(second,typeof after==='string'?after:JSON.stringify(after));
  return spawnSync(process.execPath,[executable,first,second],{encoding:'utf8',timeout:5000});
}
test('compares direction and ignores ordering, duplicate kinds and type-only edges',t=>{
  const before=graph([edge('a.ts','b.ts'),edge('a.ts','b.ts','require'),edge('a.ts','c.ts','import',true)]);
  const after=graph([edge('c.ts','a.ts','export'),edge('b.ts','a.ts'),edge('a.ts','b.ts','export')]);
  after.nodes.reverse();
  const result=run(t,before,after);
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{
    added:[{from:'b.ts',to:'a.ts'},{from:'c.ts',to:'a.ts'}],removed:[],
  });
  const reverse=run(t,after,before);
  assert.equal(reverse.status,0,reverse.stderr);
  assert.deepEqual(JSON.parse(reverse.stdout),{
    added:[],removed:[{from:'b.ts',to:'a.ts'},{from:'c.ts',to:'a.ts'}],
  });
});
test('rejects malformed reports and edge fields without leaking input paths',t=>{
  for(const after of ['{',{},graph([edge('a.ts','absent.ts')]),graph([edge('a.ts','b.ts','import','false')]),
    {...graph([]),nodes:[{id:'/absolute.ts'}]}, {...graph([]),nodes:[{id:'a.ts'},{id:'a.ts'}]}]){
    const result=run(t,graph([]),after);
    assert.equal(result.status,1);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Invalid after report/);
    assert.doesNotMatch(result.stderr,/private-after/);
  }
});
test('rejects oversized inputs and oversized comparisons before emitting JSON',t=>{
  const input=run(t,graph([]),' '.repeat(8*1024*1024+1));
  assert.equal(input.status,1);
  assert.match(input.stderr,/Invalid after report/);
  assert.equal(input.stdout,'');
  const ids=Array.from({length:75},(_,i)=>'x'.repeat(220)+i+'.ts');
  const base={nodes:ids.map(id=>({id})),edges:[],cycles:[],unresolved:[]};
  const report=run(t,base,{...base,edges:ids.slice(1).map(id=>edge(ids[0],id))});
  assert.equal(report.status,1);
  assert.equal(report.stdout,'');
  assert.match(report.stderr,/exceeds the 16 KiB response budget/);
});
