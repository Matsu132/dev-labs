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
const f=rows=>({version:'2026-07-28',rows});
const row=(code,purpose)=>({code,purpose});
const get=(index,allocation,level='note',code='PURPOSE_MATCH')=>({code,index,allocation,level});
test('five standard codes and three assigned MCP codes match their labels',()=>{
 const rows=[...[-32700,-32600,-32601,-32602,-32603].map(code=>row(code,'jsonrpc_standard')),
   ...[-32020,-32021,-32022].map(code=>row(code,'mcp_defined'))];
 assert.deepEqual(run(f(rows)),[0,{observations:rows.map((_,i)=>get(i,i<5?'JSONRPC_STANDARD':'MCP_DEFINED'))}]);
});
test('range endpoints distinguish application, generic reserved, and MCP assigned regions',()=>{
 assert.deepEqual(run(f([
  row(-32769,'application'),row(-32768,'application'),row(-32100,'application'),row(-32099,'mcp_defined'),
  row(-32023,'mcp_defined'),row(-32019,'existing_implementation'),row(-32000,'existing_implementation'),row(-31999,'application'),
 ])),[1,{observations:[
  get(0,'APPLICATION_RANGE'),get(1,'JSONRPC_RESERVED_OTHER','error','PURPOSE_ALLOCATION_MISMATCH'),
  get(2,'JSONRPC_RESERVED_OTHER','error','PURPOSE_ALLOCATION_MISMATCH'),get(3,'MCP_RESERVED_UNASSIGNED','error','PURPOSE_ALLOCATION_MISMATCH'),
  get(4,'MCP_RESERVED_UNASSIGNED','error','PURPOSE_ALLOCATION_MISMATCH'),get(5,'MCP_EXISTING_IMPLEMENTATION_RANGE'),
  get(6,'MCP_EXISTING_IMPLEMENTATION_RANGE'),get(7,'APPLICATION_RANGE'),
 ]}]);
});
test('retired codes override both parent ranges',()=>{
 assert.deepEqual(run(f([row(-32002,'existing_implementation'),row(-32042,'mcp_defined')])),[1,{observations:[
  get(0,'MCP_RETIRED','error','RETIRED_CODE_NOT_FOR_MODERN_WIRE'),get(1,'MCP_RETIRED','error','RETIRED_CODE_NOT_FOR_MODERN_WIRE'),
 ]}]);
});
test('payload fields or invalid revision and numeric type are rejected',()=>{
 assert.deepEqual(run(f([{...row(0,'application'),message:'private-marker'}])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f([row(0.5,'application')])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run({...f([row(0,'application')]),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
});
