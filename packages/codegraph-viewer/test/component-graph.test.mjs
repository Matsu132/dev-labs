import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../dist/component-graph.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const edge=(from,to,kind='import',typeOnly=false)=>({from,to,kind,typeOnly});
const graph=(files,edges)=>({nodes:files.map(id=>({id,symbols:[]})),edges,cycles:[],unresolved:[]});

function local(t,files){
  const root=mkdtempSync(join(tmpdir(),'codegraph-component-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const [name,contents] of Object.entries(files))writeFileSync(join(root,name),JSON.stringify(contents));
  return name=>join(root,name);
}

test('collapses saved runtime cycles and gives stable directed ordering independent of input order',t=>{
  const names=['a.ts','b.ts','c.ts','d.ts','island.ts','root.ts','self.ts'];
  const edges=[
    edge('a.ts','b.ts'),edge('b.ts','a.ts'),edge('c.ts','d.ts'),edge('d.ts','c.ts'),
    edge('a.ts','c.ts'),edge('b.ts','d.ts','export'),edge('a.ts','c.ts','dynamic'),
    edge('d.ts','a.ts','import',true),edge('root.ts','a.ts'),
    edge('self.ts','self.ts'),edge('island.ts','self.ts','import',true),
  ];
  const file=local(t,{'normal.json':graph(names,edges),'reverse.json':graph([...names].reverse(),[...edges].reverse())});
  const original=run(file('normal.json')),reverse=run(file('reverse.json'));
  assert.equal(original.status,0,original.stderr);
  assert.equal(reverse.status,0,reverse.stderr);
  assert.equal(reverse.stdout,original.stdout);
  assert.deepEqual(JSON.parse(original.stdout),{
    edgeDirection:'importer-to-dependency',
    components:[
      {id:0,files:['a.ts','b.ts'],cyclic:true},
      {id:1,files:['c.ts','d.ts'],cyclic:true},
      {id:2,files:['island.ts'],cyclic:false},
      {id:3,files:['root.ts'],cyclic:false},
      {id:4,files:['self.ts'],cyclic:true},
    ],
    edges:[{from:0,to:1},{from:3,to:0}],
    topologicalOrder:[2,3,0,1,4],
  });
});

test('handles empty reports and rejects invalid graph members without a partial result',t=>{
  const file=local(t,{
    'empty.json':graph([],[]),
    'unknown.json':graph(['a.ts'],[edge('a.ts','not-listed.ts')]),
    'duplicate.json':graph(['a.ts','a.ts'],[]),
  });
  const empty=run(file('empty.json'));
  assert.equal(empty.status,0,empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout),{edgeDirection:'importer-to-dependency',components:[],edges:[],topologicalOrder:[]});
  for(const name of ['unknown.json','duplicate.json','missing.json']){
    const invalid=run(file(name));
    assert.equal(invalid.status,1,invalid.stderr);
    assert.equal(invalid.stdout,'');
    assert.match(invalid.stderr,/Invalid graph/);
    assert.doesNotMatch(invalid.stderr,/<|not-listed|missing\.json/);
  }
});

test('rejects results over the byte budget without a partial graph',t=>{
  const many=Array.from({length:100},(_,i)=>`src/${'a'.repeat(180)}-${i}.ts`);
  const file=local(t,{'large.json':graph(many,[])});
  const large=run(file('large.json'));
  assert.equal(large.status,1,large.stderr);
  assert.equal(large.stdout,'');
  assert.match(large.stderr,/16 KiB response budget/);
});
