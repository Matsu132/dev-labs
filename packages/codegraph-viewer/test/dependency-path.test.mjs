import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../dist/dependency-path.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
function fixture(t,files){
  const root=mkdtempSync(join(tmpdir(),'codegraph-dependency-path-'));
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

test('chooses the shortest runtime path and breaks equal-length ties lexically',t=>{
  const root=fixture(t,{
    'a.ts':"import './c'; import './b'; import type {Z} from './z'; export type A=Z;",
    'b.ts':"import './a'; import './z';",
    'c.ts':"import './z';",
    'z.ts':"export type Z=number;",
  });
  assert.deepEqual(report(root,'a.ts','z.ts'),{from:'a.ts',to:'z.ts',maxDepth:4,path:['a.ts','b.ts','z.ts']});
  assert.deepEqual(report(root,'a.ts','a.ts'),{from:'a.ts',to:'a.ts',maxDepth:4,path:['a.ts']});
  assert.deepEqual(report(root,'z.ts','a.ts'),{from:'z.ts',to:'a.ts',maxDepth:4,path:null});
});

test('depth counts edges and a type-only link is not a path',t=>{
  const root=fixture(t,{
    'a.ts':"import './b';",
    'b.ts':"import './c';",
    'c.ts':"import type {D} from './d'; export type C=D;",
    'd.ts':"export type D=number;",
  });
  assert.deepEqual(report(root,'a.ts','c.ts','1'),{from:'a.ts',to:'c.ts',maxDepth:1,path:null});
  assert.deepEqual(report(root,'a.ts','c.ts','2'),{from:'a.ts',to:'c.ts',maxDepth:2,path:['a.ts','b.ts','c.ts']});
  assert.deepEqual(report(root,'a.ts','d.ts','16'),{from:'a.ts',to:'d.ts',maxDepth:16,path:null});
});

test('invalid paths and depth are errors rather than no-path results',t=>{
  const root=fixture(t,{'a.ts':'export {};','b.ts':'export {};'});
  for(const args of [['./a.ts','b.ts'],['a.ts','missing.ts'],['a.ts','b.ts','0'],['a.ts','b.ts','17'],['a.ts','b.ts','1e1']]){
    const result=run(root,...args);
    assert.equal(result.status,1,result.stderr);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Unknown indexed|Invalid depth/);
  }
});
