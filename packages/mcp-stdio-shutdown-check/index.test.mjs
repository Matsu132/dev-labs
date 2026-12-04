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
const f=cases=>({version:'2025-11-25',transport:'stdio',cases});
const row=(events,order='known')=>({order,events});
test('regular sequence, EOF only, early child exit and uncertain order are distinct',()=>{
 assert.deepEqual(run(f([
  row(['input_eof','child_exit']),row(['input_eof']),row(['child_exit','input_eof']),
  row(['input_eof','child_exit'],'unknown'),
 ])),[0,{observations:[
  {code:'INPUT_EOF_BEFORE_CHILD_EXIT',index:0,level:'note'},{code:'INPUT_EOF_ONLY',index:1,level:'note'},
  {code:'CHILD_EXIT_BEFORE_INPUT_EOF',index:2,level:'note'},{code:'SHUTDOWN_ORDER_UNKNOWN',index:3,level:'note'},
 ]}]);
});
test('observed exit without EOF and empty observation do not infer ordering',()=>{
 assert.deepEqual(run(f([row(['child_exit']),row([])])),[0,{observations:[
  {code:'CHILD_EXIT_ONLY',index:0,level:'note'},{code:'NO_SHUTDOWN_EVIDENCE',index:1,level:'note'},
 ]}]);
});
test('duplicate and unsupported markers are errors without exposing input values',()=>{
 assert.deepEqual(run(f([row(['child_exit','child_exit']),row(['private-marker'])])),[1,{observations:[
  {code:'REPEATED_SHUTDOWN_MARKER',index:0,level:'error'},{code:'INVALID_SHUTDOWN_MARKER',index:1,level:'error'},
 ]}]);
});
test('unsupported revision and excessive or extra data fail input validation',()=>{
 assert.deepEqual(run({...f([row([])]),version:'2026-07-28'}),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(513).fill(row([])))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f([{...row([]),exitCode:0}])),[2,{code:'INVALID_INPUT'}]);
});
