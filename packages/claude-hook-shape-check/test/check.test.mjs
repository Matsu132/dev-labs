import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {checkHooks} from '../src/index.ts';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const examples=fileURLToPath(new URL('../examples/',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const codes=result=>JSON.parse(result.stdout).findings.map(f=>f.code);
const handler={type:'command',command:'INERT_PRIVATE_PLACEHOLDER'};

test('settings and explicit hooks-only examples use stable codes without values',()=>{
 const positive=run(join(examples,'settings.json'));
 assert.equal(positive.status,0,positive.stderr);
 assert.deepEqual(codes(positive),[]);
 const negative=run('--hooks-only',join(examples,'invalid-hooks.json'));
 assert.equal(negative.status,1,negative.stderr);
 assert.deepEqual(codes(negative),[
  'UNKNOWN_EVENT','INVALID_MATCHER','COMMAND_MISSING','INVALID_TIMEOUT',
  'UNKNOWN_HANDLER_TYPE','HANDLER_TYPE_MISSING','DUPLICATE_HANDLER',
 ]);
 assert.doesNotMatch(negative.stdout+negative.stderr,/SyntheticUnknown|INERT_SYNTHETIC_PLACEHOLDER/);
});
test('supports documented matcher shapes without executing or applying the expression',()=>{
 assert.deepEqual(checkHooks({PostToolUse:[
  {hooks:[handler]},
  {matcher:'*',hooks:[handler,handler]},
  {matcher:'',hooks:[handler]},
  {matcher:'CustomTool|Write',hooks:[handler]},
  {matcher:'^NotAMatch$',hooks:[handler]},
 ]},true),[{code:'DUPLICATE_HANDLER',eventIndex:0,groupIndex:1,handlerIndex:0}]);
 assert.deepEqual(checkHooks({PreToolUse:[
  {matcher:7,hooks:[handler]}, {matcher:'a,'.repeat(260),hooks:[handler]},
  {matcher:'Edit,',hooks:[handler]}, {matcher:'[',hooks:[handler]},
 ]},true).map(f=>f.code),Array(4).fill('INVALID_MATCHER'));
});
test('duplicate comparison is deterministic across object key order but not events or matchers',()=>{
 const a={...handler,args:['inert-a','inert-b'],timeout:3}, b={timeout:3,args:['inert-a','inert-b'],...handler};
 const findings=checkHooks({PreToolUse:[
  {matcher:'Read',hooks:[a,b,{...b,args:['inert-b','inert-a']}]},
  {matcher:'Write',hooks:[a]},
 ],PostToolUse:[{matcher:'Read',hooks:[a]}]},true);
 assert.deepEqual(findings,[{code:'DUPLICATE_HANDLER',eventIndex:0,groupIndex:0,handlerIndex:1}]);
});
test('bounds file and collection input; malformed shapes never print snippets or paths',t=>{
 const dir=mkdtempSync(join(tmpdir(),'private-hook-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'private-settings.json');
 for(const text of ['{"private-broken"', ' '.repeat(256*1024+1)]){
  writeFileSync(file,text);
  const result=run(file);
  assert.equal(result.status,2);
  assert.deepEqual(codes(result),['INVALID_INPUT']);
  assert.doesNotMatch(result.stdout+result.stderr,/private/);
 }
 assert.deepEqual(checkHooks({PreToolUse:[{hooks:Array(513).fill(handler)}]},true),[{code:'INPUT_LIMIT'}]);
 assert.deepEqual(checkHooks({hooks:[]} ),[{code:'INVALID_HOOKS'}]);
});
