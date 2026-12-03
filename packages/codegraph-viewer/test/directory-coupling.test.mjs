import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../dist/directory-coupling.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});

function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'codegraph-directory-coupling-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const dir of ['left/nested','right','types'])mkdirSync(join(root,dir),{recursive:true});
  writeFileSync(join(root,'root.ts'),"import './left/a'; import './other';");
  writeFileSync(join(root,'other.ts'),'export {};');
  writeFileSync(join(root,'left/a.ts'),"import '../right/b'; export {b} from '../right/b'; import type {T} from '../types/t'; export type U=T;");
  writeFileSync(join(root,'left/nested/c.ts'),"import '../../right/b'; import '../a';");
  writeFileSync(join(root,'right/b.ts'),"import '../left/a'; export const b=1;");
  writeFileSync(join(root,'types/t.ts'),'export type T=number;');
  return root;
}

test('counts cross-group runtime pairs, preserving direction and the root bucket',t=>{
  const result=run(fixture(t));
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stderr,'');
  assert.deepEqual(JSON.parse(result.stdout),{total:3,truncated:false,pairs:[
    {from:'left',to:'right',filePairs:2},
    {from:'.',to:'left',filePairs:1},
    {from:'right',to:'left',filePairs:1},
  ]});
});

test('ranking is deterministic and an explicit row limit signals truncation',t=>{
  const root=fixture(t);
  const first=run(root,'2'),second=run(root,'2');
  assert.equal(first.status,0,first.stderr);
  assert.equal(second.status,0,second.stderr);
  assert.equal(first.stdout,second.stdout);
  assert.deepEqual(JSON.parse(first.stdout),{total:3,truncated:true,pairs:[
    {from:'left',to:'right',filePairs:2},
    {from:'.',to:'left',filePairs:1},
  ]});
});

test('empty results and invalid limits have distinct outcomes',t=>{
  const root=mkdtempSync(join(tmpdir(),'codegraph-empty-coupling-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const empty=run(root);
  assert.equal(empty.status,0,empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout),{total:0,truncated:false,pairs:[]});
  for(const limit of ['0','41','1.5','1e1','-1']){
    const result=run(root,limit);
    assert.equal(result.status,1,result.stderr);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Invalid limit/);
  }
});
