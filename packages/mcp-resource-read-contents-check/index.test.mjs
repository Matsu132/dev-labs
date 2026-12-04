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
const f=responses=>({version:'2026-07-28',responses});
const done=contents=>({result:{resultType:'complete',contents}});
test('multiple entries, empty bodies and empty list are valid',()=>{
 assert.deepEqual(run(f([done([{uri:'app://sample/text',text:''},{uri:'app://sample/blob',mimeType:'text/plain',blob:''}]),done([])])),[0,{findings:[],outcomes:{complete:2,protocolError:0,inputRequired:0}}]);
});
test('wrong shape fields and body exclusivity are redacted and position coded',()=>{
 const data=[null,{uri:1,mimeType:false,text:'private-value',blob:'private-value'},
  {uri:'app://inert',text:1},{uri:'app://inert'}];
 assert.deepEqual(run(f([done(data)])),[1,{findings:[
  {code:'INVALID_CONTENT_ENTRY',index:0,contentIndex:0},
  {code:'INVALID_CONTENT_URI',index:0,contentIndex:1},{code:'INVALID_CONTENT_MIME',index:0,contentIndex:1},
  {code:'INVALID_CONTENT_BODY_SHAPE',index:0,contentIndex:1},
  {code:'INVALID_CONTENT_BODY_SHAPE',index:0,contentIndex:2},{code:'INVALID_CONTENT_BODY_SHAPE',index:0,contentIndex:3},
 ],outcomes:{complete:1,protocolError:0,inputRequired:0}}]);
});
test('errors and interim responses are counted separately, malformed success flagged',()=>{
 assert.deepEqual(run(f([{error:{code:-32602,message:'private-error'}},{result:{resultType:'input_required'}},{result:{contents:[]}}])),[1,{findings:[
  {code:'INVALID_COMPLETE_CONTENTS',index:2},
 ],outcomes:{complete:0,protocolError:1,inputRequired:1}}]);
});
test('rejects invalid containers and bound overflow',()=>{
 assert.deepEqual(run(f(Array(513).fill(done([])))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f([done([{uri:'app://inert',text:'x'.repeat(256*1024)}])])),[2,{code:'INVALID_INPUT'}]);
});
