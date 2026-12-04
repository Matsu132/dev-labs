import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const command='inert-sample';
const member=(path,kind='file')=>({path,kind});
function run(t,m,i){
  const dir=mkdtempSync(join(tmpdir(),'rubygem-members-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const args=[m,i].map((x,n)=>{
    const path=join(dir,'fixture'+n);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for(const text of [dir,command,'exe/','bin/'])assert.ok(!r.stdout.includes(text));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('uses default bin and honors explicit bindir with two distinct scripts',t=>{
  assert.deepEqual(run(t,{executables:[command]},[member('bin/'+command)]),{status:0,state:'matched',bindirSource:'default',findings:[]});
  assert.deepEqual(run(t,{bindir:'exe',executables:[command,'diag']},[member('exe/diag'),member('exe/'+command)]),
    {status:0,state:'matched',bindirSource:'explicit',findings:[]});
  assert.deepEqual(run(t,{bindir:'.',executables:[command]},[member(command)]),{status:0,state:'matched',bindirSource:'explicit',findings:[]});
});
test('detects missing member, duplicate declaration and full path instead of basename',t=>{
  const m={bindir:'exe',executables:[command,command,'exe/diag','other']};
  assert.deepEqual(run(t,m,[member('bin/'+command),member('exe/other')]),{status:1,state:'findings',bindirSource:'explicit',findings:[
    {code:'EXECUTABLE_MEMBER_MISSING',execIndex:0},{code:'DUPLICATE_EXECUTABLE',execIndex:1,firstExecIndex:0},
    {code:'EXECUTABLE_MUST_BE_BASENAME',execIndex:2}
  ]});
});
test('directory and symlink rows do not count, and duplicate member paths are ambiguous',t=>{
  const m={executables:[command,'linked']};
  const files=[member('bin/'+command),member('bin/'+command+'/','directory'),member('bin/linked','symlink')];
  assert.deepEqual(run(t,m,files),{status:1,state:'findings',bindirSource:'default',findings:[
    {code:'EXECUTABLE_MEMBER_DUPLICATE',execIndex:0,memberIndexes:[0,1]},
    {code:'EXECUTABLE_MEMBER_NOT_FILE',execIndex:1,memberIndex:2}
  ]});
});
test('distinguishes explicitly empty declarations from unsupported or invalid inputs',t=>{
  assert.deepEqual(run(t,{executables:[]},[]),{status:0,state:'not-applicable',bindirSource:'default',findings:[]});
  assert.deepEqual(run(t,{bindir:'src/..',executables:[command]},[]),{status:2,code:'UNSUPPORTED_BINDIR'});
  assert.deepEqual(run(t,{executables:[command]},[member('bin//invalid')]),{status:2,code:'INVALID_MEMBER_PATH',index:0});
  assert.deepEqual(run(t,'{"executables":[],"executable\\u0073":[]}',[]),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'metadata'});
  assert.deepEqual(run(t,{executables:[command]},'x'.repeat(262145)),{status:2,code:'INVALID_INPUT'});
});
