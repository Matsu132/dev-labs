import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
function run(rows){
 const dir=mkdtempSync(join(tmpdir(),'mcp-progress-'));
 try{
  const path=join(dir,'in.json');
  writeFileSync(path,JSON.stringify(rows));
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),path],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const fixture=cases=>({version:'2026-07-28',cases});
const row=(kind,expectedSource,d={})=>({kind,expectedSource,declaration:{name:'synthetic-marker',...d}});
test('explicit tool title wins over annotation, which wins over name',()=>{
 assert.deepEqual(run(fixture([
  row('tool','title',{title:'',annotations:{title:'inert'}}),
  row('tool','annotations.title',{annotations:{title:'inert'}}),
  row('tool','name',{annotations:{readOnlyHint:true}}),
 ])),[0,{observations:[
  {code:'DISPLAY_SOURCE_MATCH',index:0,source:'title'},
  {code:'DISPLAY_SOURCE_MATCH',index:1,source:'annotations.title'},
  {code:'DISPLAY_SOURCE_MATCH',index:2,source:'name'},
 ]}]);
});
test('resource and prompt never use an annotation title',()=>{
 assert.deepEqual(run(fixture([
  row('prompt','name',{annotations:{title:'private-marker'}}),
  row('resource','title',{title:'private-marker',annotations:{title:'inert'}}),
  row('resource','annotations.title',{annotations:{title:'inert'}}),
 ])),[1,{observations:[
  {code:'DISPLAY_SOURCE_MATCH',index:0,source:'name'},
  {code:'DISPLAY_SOURCE_MATCH',index:1,source:'title'},
  {code:'DISPLAY_SOURCE_MISMATCH',index:2,source:'name'},
 ]}]);
});
test('malformed declarations do not silently fall back',()=>{
 assert.deepEqual(run(fixture([
  row('tool','name',{annotations:{title:1}}),row('resource','name',{title:null}),row('prompt','name',{name:''}),
 ])),[1,{observations:[
  {code:'INVALID_TOOL_ANNOTATION_DISPLAY_TITLE',index:0},
  {code:'INVALID_DISPLAY_DECLARATION',index:1},{code:'INVALID_DISPLAY_DECLARATION',index:2},
 ]}]);
});
test('unsupported profile and too many rows are invalid fixtures',()=>{
 assert.deepEqual(run({...fixture([row('tool','name')]),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(fixture(Array(513).fill(row('tool','name')))),[2,{code:'INVALID_INPUT'}]);
});
