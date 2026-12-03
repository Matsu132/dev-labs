import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../dist/cycle.js',import.meta.url));
function fixture(t,files){
  const root=mkdtempSync(join(tmpdir(),'codegraph-cycle-explain-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const [file,source] of Object.entries(files))writeFileSync(join(root,file),source);
  return root;
}
const run=(root,seed)=>spawnSync(process.execPath,[cli,root,seed],{encoding:'utf8',timeout:5000});

test('a self-import yields a closed one-hop chain',t=>{
  const root=fixture(t,{'a.ts':"import './a';"});
  const result=run(root,'a.ts');
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{file:'a.ts',cycle:['a.ts','a.ts']});
});

test('branching SCC returns one shortest deterministic runtime loop through the seed',t=>{
  const root=fixture(t,{
    'a.ts':"import './d'; import './c'; import './b';",
    'b.ts':"import './a';",
    'c.ts':"import './a';",
    'd.ts':"import './e';",
    'e.ts':"import './a';",
  });
  const result=run(root,'a.ts');
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{file:'a.ts',cycle:['a.ts','b.ts','a.ts']});
  const branch=run(root,'d.ts');
  assert.equal(branch.status,0,branch.stderr);
  assert.deepEqual(JSON.parse(branch.stdout),{file:'d.ts',cycle:['d.ts','e.ts','a.ts','d.ts']});
});

test('acyclic and type-only loops return null, and unknown seeds fail without JSON',t=>{
  const root=fixture(t,{
    'a.ts':"import type {B} from './b'; export type A = B;",
    'b.ts':"import type {A} from './a'; export type B = A;",
    'c.ts':"import './a';",
  });
  for(const file of ['a.ts','c.ts']){
    const result=run(root,file);
    assert.equal(result.status,0,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout),{file,cycle:null});
  }
  const unknown=run(root,'./a.ts');
  assert.equal(unknown.status,1,unknown.stderr);
  assert.equal(unknown.stdout,'');
  assert.match(unknown.stderr,/Unknown indexed file/);
});

test('an over-budget loop fails without a partial chain',t=>{
  const files=Object.fromEntries(Array.from({length:129},(_,i)=>['f'+i+'.ts',"import './f"+((i+1)%129)+"';"]));
  const result=run(fixture(t,files),'f0.ts');
  assert.equal(result.status,1,result.stderr);
  assert.equal(result.stdout,'');
  assert.match(result.stderr,/exceeds 128 hops/);
});
