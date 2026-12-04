import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const req=(id,token)=>({type:'request',id,token});
const prog=(token,progress)=>({type:'progress',token,progress});
const done=id=>({type:'complete',id});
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
test('parallel typed tokens, fractional progress, and optional notifications',()=>{
 assert.deepEqual(run([req('a',1),req('b','1'),prog(1,0.5),prog('1',0),prog(1,0.75),done('a'),done('b'),req('c'),done('c'),req('d',1),prog(1,0)]),[0,{findings:[]}]);
});
test('duplicate, absent, completed, and non-increasing findings are distinct and redacted',()=>{
 assert.deepEqual(run([req('a','private-label'),req('b','private-label'),prog('unknown-label',1),prog('private-label',2),done('b'),prog('private-label',2),done('a'),prog('private-label',3)]),[1,{findings:[
  {code:'DUPLICATE_ACTIVE_TOKEN',index:1},{code:'UNKNOWN_PROGRESS_TOKEN',index:2},
  {code:'PROGRESS_NOT_INCREASING',index:5},{code:'PROGRESS_AFTER_COMPLETION',index:7},
 ]}]);
});
test('request correlation stays stable after a duplicate request ID',()=>{
 assert.deepEqual(run([req(1,'a'),req(1,'b'),done('1'),done(1)]),[1,{findings:[
  {code:'DUPLICATE_ACTIVE_REQUEST',index:1},{code:'COMPLETION_WITHOUT_REQUEST',index:2},
 ]}]);
});
test('invalid types and bounds return fixed codes without partial findings',()=>{
 for(const rows of [[prog('missing',1),req('id',1.5)],Array(2049).fill(req('id')),[req('id','x'.repeat(256*1024))]])
  assert.deepEqual(run(rows),[2,{code:'INVALID_INPUT'}]);
});
