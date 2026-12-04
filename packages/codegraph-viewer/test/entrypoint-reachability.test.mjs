import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../dist/entrypoint-reachability.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});

function fixture(t,files){
  const root=mkdtempSync(join(tmpdir(),'codegraph-reachability-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const [name,source] of Object.entries(files))writeFileSync(join(root,name),source);
  return root;
}

function report(...args){
  const result=run(...args);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout);
}

test('traverses runtime edges from every distinct explicit entry and sorts disconnected cycle members',t=>{
  const root=fixture(t,{
    'main.ts':"import './a'; import './missing'; import type {T} from './types'; export type U=T;",
    'a.ts':"import './main';",
    'second.ts':"export * from './b';",
    'b.ts':"export const value=1;",
    'x.ts':"import './y'; import './ignored-missing';",
    'y.ts':"import './x';",
    'types.ts':"export type T=number;",
  });
  const expected={
    entrypoints:['main.ts','second.ts'],
    reachableCount:4,
    unreachableCount:3,
    unresolvedFromReachable:1,
    truncated:false,
    candidates:['types.ts','x.ts','y.ts'],
  };
  assert.deepEqual(report(root,'second.ts','main.ts','main.ts'),expected);
  assert.deepEqual(report(root,'main.ts','second.ts'),expected);
  assert.deepEqual(report(root,'main.ts').candidates,['b.ts','second.ts','types.ts','x.ts','y.ts']);
});

test('missing or malformed entry selection returns no report',t=>{
  const root=fixture(t,{'a.ts':'export {};'});
  for(const args of [[],['a.ts','missing.ts'],['./a.ts'],Array(17).fill('a.ts')]){
    const result=run(root,...args);
    assert.equal(result.status,1,result.stderr);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Unknown indexed entrypoint|Usage:/);
  }
});

test('limits candidate output while retaining exact counts',t=>{
  const root=fixture(t,Object.fromEntries(Array.from({length:43},(_,i)=>[
    `module-${String(i).padStart(2,'0')}.ts`,'export {};',
  ])));
  const result=report(root,'module-42.ts');
  assert.equal(result.reachableCount,1);
  assert.equal(result.unreachableCount,42);
  assert.equal(result.truncated,true);
  assert.equal(result.candidates.length,40);
  assert.equal(result.candidates[0],'module-00.ts');
  assert.equal(result.candidates.at(-1),'module-39.ts');
});
