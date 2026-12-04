import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const c=(subpath,...conditions)=>({subpath,conditions});
const pack=(...paths)=>[{files:paths.map(path=>({path}))}];
const call=(index,code,notice)=>notice?{index,code,notice}:{index,code};
function run(t,manifest,report,cases){
  const dir=mkdtempSync(join(tmpdir(),'packed-exports-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const files=[manifest,report,cases].map((x,i)=>{
    const path=join(dir,'fixture'+i);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const r=spawnSync(process.execPath,[cli,...files],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  assert.ok(!r.stdout.includes('dist/') && !r.stdout.includes(dir));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('checks separate import and require branches against one saved file list',t=>{
  const m={exports:{import:'./dist/mod.js',require:'./dist/legacy.cjs'}};
  const cases=[c('.','node','import'),c('.','require','node')];
  assert.deepEqual(run(t,m,pack('dist/legacy.cjs'),cases),{status:1,issues:1,results:[
    call(0,'PACKED_TARGET_MISSING'),call(1,'PACKED_TARGET_PRESENT')
  ]});
  assert.deepEqual(run(t,m,pack('dist/legacy.cjs','dist/mod.js'),cases),{status:0,issues:0,results:[
    call(0,'PACKED_TARGET_PRESENT'),call(1,'PACKED_TARGET_PRESENT')
  ]});
});
test('preserves first matching key, including early default without trying a later file',t=>{
  const m={exports:{'.':{default:'./dist/base.js',import:'./dist/mod.js'}}};
  assert.deepEqual(run(t,m,pack('dist/mod.js'),[c('.','import')]),{status:1,issues:1,results:[
    call(0,'PACKED_TARGET_MISSING','DEFAULT_PRECEDES_ENABLED_CONDITION')
  ]});
});
test('nested no-match falls through, while nested null terminates selection',t=>{
  const m={exports:{'./feature':{node:{development:'./dist/dev.js',require:null},default:'./dist/prod.js'}}};
  assert.deepEqual(run(t,m,pack('dist/prod.js'),[c('./feature','node','import'),c('./feature','node','require')]),{status:1,issues:1,results:[
    call(0,'PACKED_TARGET_PRESENT'),call(1,'EXPORT_BLOCKED')
  ]});
});
test('separates unsupported patterns and arrays from genuinely absent subpaths and conditions',t=>{
  const m={exports:{'.':['./dist/a.js'],'./pattern/*':'./dist/*.js','./feature':{import:'./dist/mod.js'},'./literal':'./dist/one.js'}};
  assert.deepEqual(run(t,m,pack('dist/one.js'),[c('.','node'),c('./literal'),c('./pattern/readme'),c('./feature','require')]),{status:1,issues:3,results:[
    call(0,'UNSUPPORTED_EXPORT_TARGET'),call(1,'PACKED_TARGET_PRESENT'),call(2,'UNSUPPORTED_SUBPATH_PATTERN'),call(3,'NO_MATCHING_CONDITION')
  ]});
  assert.deepEqual(run(t,{exports:{'.':'./dist/one.js'}},pack('dist/one.js'),[c('./other')]),{status:1,issues:1,results:[call(0,'SUBPATH_NOT_EXPORTED')]});
});
test('rejects ambiguous JSON keys, malformed input and mutually exclusive conditions',t=>{
  assert.deepEqual(run(t,'{"exports":{"import":"./a.js","impor\\u0074":"./b.js"}}',pack('b.js'),[c('.','import')]),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'manifest'});
  assert.deepEqual(run(t,{exports:'./dist/a.js'},pack('dist/a.js'),[c('.','import','require')]),{status:2,code:'INVALID_CASE',index:0});
  assert.deepEqual(run(t,{exports:'./dist/a.js'},[{files:[{}]}],[c('.')]),{status:2,code:'INVALID_PACK_ROW',index:0});
  assert.deepEqual(run(t,{exports:'./dist/a.js'},'x'.repeat(262145),[c('.')]),{status:2,code:'INVALID_INPUT'});
});
