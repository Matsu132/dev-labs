import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const classPath='fixture/synthetic/Main.class';
const member=(path,kind='file')=>({path,kind});
const list=(...members)=>({layout:'standard',members});
const text='Manifest-Version: 1.0\nMain-Class: fixture.synthetic.Main\n';
function run(t,m,i){
  const dir=mkdtempSync(join(tmpdir(),'jar-inventory-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'MANIFEST.MF'),b=join(dir,'members.json');
  writeFileSync(a,m);
  writeFileSync(b,typeof i==='string'?i:JSON.stringify(i));
  const r=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for(const raw of [dir,classPath,'fixture.synthetic.Main'])assert.ok(!r.stdout.includes(raw));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('matches literal root class names and standard continuations in the main section',t=>{
  const expected={status:0,state:'matched',findings:[]};
  assert.deepEqual(run(t,text,list(member(classPath))),expected);
  const folded='Manifest-Version: 1.0\r\nmAiN-cLaSs: fixture.synth\r\n etic.Main\r\n\r\nName: path\r\nMain-Class: Other\r\n';
  assert.deepEqual(run(t,folded,list(member(classPath))),expected);
  assert.deepEqual(run(t,text.replaceAll('\n','\r'),list(member(classPath))),expected);
});
test('distinguishes missing classes and metadata, wrong member kind and duplicate headers',t=>{
  assert.deepEqual(run(t,text,list(member('Fixture/synthetic/Main.class'))),{status:1,state:'missing',findings:[{code:'BASE_CLASS_NOT_LISTED',line:2}]});
  assert.deepEqual(run(t,text,list(member(classPath+'/','directory'))),{status:1,state:'missing',findings:[{code:'CLASS_MEMBER_NOT_FILE',line:2,index:0}]});
  assert.deepEqual(run(t,text+'MAIN-CLASS: Other\n',list(member(classPath))),{status:1,state:'unconfirmed',findings:[{code:'DUPLICATE_MAIN_CLASS_HEADER',lines:[2,3]}]});
  assert.deepEqual(run(t,'Manifest-Version: 1.0\n\nName: directory\nMain-Class: Other\n',list()),{status:1,state:'absent',findings:[{code:'MAIN_CLASS_HEADER_MISSING'}]});
});
test('does not assume alternative launch layouts resolve to an ordinary root entry',t=>{
  const special={status:1,state:'unconfirmed',findings:[{code:'SPECIAL_LAYOUT_UNCONFIRMED',line:2}]};
  assert.deepEqual(run(t,text,{layout:'unknown',members:[member(classPath)]}),special);
  assert.deepEqual(run(t,text,list(member('BOOT-INF/classes/'+classPath))),special);
  assert.deepEqual(run(t,text+'Multi-Release: true\n',list(member('META-INF/versions/21/'+classPath))),{status:1,state:'unconfirmed',findings:[{code:'VERSIONED_CLASS_ONLY_UNCONFIRMED',line:2}]});
  assert.deepEqual(run(t,text+'Class-Path: other.jar\n',list(member('other.jar'))),{status:1,state:'missing',findings:[{code:'BASE_CLASS_NOT_LISTED',line:2}]});
});
test('limits the saved manifest by bytes and refuses ambiguous inventory evidence',t=>{
  assert.deepEqual(run(t,' continuation\n',list()),{status:2,code:'CONTINUATION_WITHOUT_HEADER',line:1});
  assert.deepEqual(run(t,'Title: '+'é'.repeat(33)+'\n',list()),{status:2,code:'MANIFEST_LINE_LIMIT',line:1});
  assert.deepEqual(run(t,text.trimEnd(),list()),{status:2,code:'MANIFEST_LINE_NOT_TERMINATED',line:2});
  assert.deepEqual(run(t,text,list(member(classPath),member(classPath))),{status:1,state:'unconfirmed',findings:[{code:'DUPLICATE_CLASS_MEMBER',line:2,indexes:[0,1]}]});
  assert.deepEqual(run(t,text,'{"layout":"standard","members":[],"member\\u0073":[]}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'inventory'});
});
