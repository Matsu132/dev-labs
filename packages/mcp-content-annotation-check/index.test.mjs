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
const input=items=>({version:'2026-07-28',items});
const row=(annotations,kind='content')=>({kind,annotations});
test('omitted fields and boundary values are tolerated',()=>{
 assert.deepEqual(run(input([{kind:'resource'},row({}),row({audience:[],priority:0,lastModified:'2024-02-29T01:02:03.4-05:30'}),row({audience:['user','assistant'],priority:1,lastModified:'2026-07-28T00:00:00Z'},'resource')])),[0,{findings:[]}]);
});
test('invalid types and roles are errors and never echo values',()=>{
 assert.deepEqual(run(input([row(null),row({audience:['private-marker'],priority:'1',lastModified:false})])),[1,{findings:[
  {code:'INVALID_ANNOTATIONS',index:0,level:'error'},{code:'INVALID_AUDIENCE',index:1,level:'error'},
  {code:'INVALID_PRIORITY',index:1,level:'error'},{code:'INVALID_LAST_MODIFIED',index:1,level:'error'},
 ]}]);
});
test('priority range and calendar/date profile produce non-failing notes',()=>{
 assert.deepEqual(run(input([row({priority:1.5,lastModified:'2026-02-29T00:00:00Z'}),row({priority:-0.5,lastModified:'2026-07-28T00:00:00+02:99'})])),[0,{findings:[
  {code:'PRIORITY_OUTSIDE_PROFILE',index:0,level:'note'},{code:'LAST_MODIFIED_OUTSIDE_PROFILE',index:0,level:'note'},
  {code:'PRIORITY_OUTSIDE_PROFILE',index:1,level:'note'},{code:'LAST_MODIFIED_OUTSIDE_PROFILE',index:1,level:'note'},
 ]}]);
});
test('wrong profile, row kind or bounds are invalid input',()=>{
 assert.deepEqual(run({...input([row({})]),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(input([row({},'tool')])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(input(Array(513).fill(row({})))),[2,{code:'INVALID_INPUT'}]);
});
