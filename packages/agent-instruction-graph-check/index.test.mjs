import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const run = entries => {
 const d=mkdtempSync(join(tmpdir(),'instruction-fixtures-'));
 try {
  const file=join(d,'manifest.json');
  const files=entries.map(([path,content])=>({path,content}));
  writeFileSync(file,JSON.stringify({files}));
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),file],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 } finally {rmSync(d,{recursive:true,force:true});}
};
test('nested scopes and home imports are informational, fenced samples ignored',()=>{
 assert.deepEqual(run([['CLAUDE.md','@docs/info.md\n@~/private-marker\n~~~text\n@missing.md\n~~~'],['docs/info.md','Example'],['AGENTS.md','Example'],['docs/inner/AGENTS.md','Example']]),[0,{findings:[
  {code:'NESTED_AGENTS_SCOPE',path:'docs/inner/AGENTS.md',relatedPath:'AGENTS.md'},
  {code:'IMPORT_UNVERIFIABLE',path:'CLAUDE.md',line:2},
 ]}]);
});
test('relative imports are anchored to source and report missing and cycle',()=>{
 assert.deepEqual(run([['docs/CLAUDE.md','@missing.md\n@file.md'],['docs/file.md','@./CLAUDE.md'],['missing.md','Unrelated']]),[1,{findings:[
  {code:'IMPORT_MISSING',path:'docs/CLAUDE.md',line:1},
  {code:'IMPORT_CYCLE',path:'docs/file.md',line:1,relatedPath:'docs/CLAUDE.md'},
 ]}]);
});
test('exact depth passes, one more edge fails',()=>{
 const chain=n=>[['CLAUDE.md','@m1.md'], ...Array.from({length:n},(_,i)=>['m'+(i+1)+'.md',i+1===n?'note':'@m'+(i+2)+'.md'])];
 assert.deepEqual(run(chain(5)),[0,{findings:[]}]);
 assert.deepEqual(run(chain(6)),[1,{findings:[{code:'IMPORT_DEPTH_LIMIT',path:'CLAUDE.md',line:1,relatedPath:'m1.md'}]}]);
});
test('file budget counts UTF-8 bytes and never prints contents',()=>{
 assert.deepEqual(run([['CLAUDE.md','ü'.repeat(4096)]]),[0,{findings:[]}]);
 assert.deepEqual(run([['CLAUDE.md','ü'.repeat(4096)+'x']]),[1,{findings:[{code:'FILE_SIZE_BUDGET',path:'CLAUDE.md'}]}]);
});
test('duplicate or noncanonical entries return fixed code',()=>{
 assert.deepEqual(run([['CLAUDE.md','a'],['CLAUDE.md','b']]),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run([['folder/../CLAUDE.md','a']]),[2,{code:'INVALID_INPUT'}]);
});
