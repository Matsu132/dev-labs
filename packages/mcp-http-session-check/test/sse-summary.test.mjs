import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {summarizeSse} from '../src/sse-summary.mjs';

const expected=(commentLines,dispatchedDataRecords,unterminatedDataRecord=false)=>
  ({commentLines,dispatchedDataRecords,unterminatedDataRecord});

test('comments keep the transport active but do not dispatch application records',()=>{
  assert.deepEqual(summarizeSse(': first\n\n: second\n\n'),expected(2,0));
});
test('empty and multi-line data are dispatched only after an actual blank line',()=>{
  assert.deepEqual(summarizeSse('data:\n\n: another\r\ndata: a\r\ndata: b\r\n\r\n'),expected(1,2));
});
test('CR line separators and a data field with no colon are legal',()=>{
  assert.deepEqual(summarizeSse('data\r\rid: no-data\r\r'),expected(0,1));
});
test('EOF does not dispatch pending data or invent an extra blank line',()=>{
  for(const input of ['data: still pending','data: still pending\n','data: still pending\r\n']){
    assert.deepEqual(summarizeSse(input),expected(0,0,true));
  }
});
test('CLI returns only aggregate counts from the saved fixture',()=>{
  const cli=fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
  const src=fileURLToPath(new URL('../examples/keepalive.sse',import.meta.url));
  const r=spawnSync(process.execPath,[cli,'--sse-summary',src],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
  assert.deepEqual(JSON.parse(r.stdout),{mode:'sse-summary',...expected(2,1)});
  assert.doesNotMatch(r.stdout,/synthetic|fixture-event|keepalive\.sse/);
});
test('SSE mode preserves the total input size limit and the redacted diagnostic',t=>{
  const root=mkdtempSync(join(tmpdir(),'sse-fixture-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const src=join(root,'large-synthetic.sse');
  writeFileSync(src,' '.repeat(512*1024+1));
  const cli=fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
  const r=spawnSync(process.execPath,[cli,'--sse-summary',src],{encoding:'utf8'});
  assert.equal(r.status,2,r.stderr);
  assert.deepEqual(JSON.parse(r.stdout),{mode:null,findings:[{code:'INVALID_FIXTURE',record:null}]});
});
