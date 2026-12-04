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
const f=keys=>({version:'2026-07-28',keys});
test('generic, reserved prefix and exact unprefixed names are distinct',()=>{
 assert.deepEqual(run(f(['com.example/key_1','traceparent','progressToken','io.modelcontextprotocol/protocolVersion','com.example.mcp/sample','dev.MCP/sample','ProgressToken'])),[0,{observations:[
  {code:'GENERIC_METADATA_KEY',index:0},{code:'RESERVED_PROTOCOL_KEY',index:1},{code:'RESERVED_PROTOCOL_KEY',index:2},
  {code:'RESERVED_PROTOCOL_PREFIX',index:3},{code:'GENERIC_METADATA_KEY',index:4},
  {code:'RESERVED_PROTOCOL_PREFIX',index:5},{code:'GENERIC_METADATA_KEY',index:6},
 ]}]);
});
test('empty names follow the dated metadata grammar',()=>{
 assert.deepEqual(run(f(['','com.example/','io.mcp/'])),[0,{observations:[
  {code:'GENERIC_METADATA_KEY',index:0},{code:'GENERIC_METADATA_KEY',index:1},{code:'RESERVED_PROTOCOL_PREFIX',index:2},
 ]}]);
});
test('invalid prefix, separator, name, and item type return different redacted codes',()=>{
 assert.deepEqual(run(f(['/sample','com.-example/sample','com.example/_private-marker','a/b/c',{} ,'trailing\n'])),[1,{observations:[
  {code:'INVALID_KEY_PREFIX',index:0},{code:'INVALID_KEY_PREFIX',index:1},{code:'INVALID_KEY_NAME',index:2},
  {code:'INVALID_KEY_SEPARATOR',index:3},{code:'INVALID_KEY_INPUT',index:4},{code:'INVALID_KEY_NAME',index:5},
 ]}]);
});
test('values and excessive or malformed fixtures return the fixed input code',()=>{
 assert.deepEqual(run({...f(['a']),values:{a:'synthetic'}}),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(1025).fill('sample'))),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run({...f(['a']),version:'2025-11-25'}),[2,{code:'INVALID_INPUT'}]);
});
