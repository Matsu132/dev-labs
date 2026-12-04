import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const root='example.invalid/inert';
const profile=(tag,moduleDirectory='.',repositoryModulePath=root)=>({tag,moduleDirectory,repositoryModulePath});
const mod=(s=root)=>'module '+s+'\n';
function run(t,m,p){
  const dir=mkdtempSync(join(tmpdir(),'go-module-release-profile-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'excerpt'),b=join(dir,'profile.json');
  writeFileSync(a,m);
  writeFileSync(b,typeof p==='string'?p:JSON.stringify(p));
  const r=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  assert.ok(!r.stdout.includes(root)&&!r.stdout.includes(dir));
  return {status:r.status,...JSON.parse(r.stdout)};
}
const result=(status,state,layout,...codes)=>({status,state,layout,findings:codes.map(code=>({code}))});
test('accepts plain root v0/v1, optional simple quoted directives and ordinary prerelease',t=>{
  assert.deepEqual(run(t,mod(),profile('v0.3.0')),result(0,'matched','root'));
  assert.deepEqual(run(t,'// inert\r\nmodule "'+root+'" // note\r\n',profile('v1.2.3-rc.1')),result(0,'matched','root'));
  assert.deepEqual(run(t,mod(root+'/v2notes'),profile('v2notes/v1.2.3','v2notes')),result(0,'matched','submodule'));
});
test('matches v2 module paths in root and both supported physical major-directory layouts',t=>{
  assert.deepEqual(run(t,mod(root+'/v2'),profile('v2.0.0')),result(0,'matched','root'));
  assert.deepEqual(run(t,mod(root+'/v2'),profile('v2.0.0','v2')),result(0,'matched','major-version-directory'));
  assert.deepEqual(run(t,mod(root+'/tools/v2'),profile('tools/v2.1.0','tools')),result(0,'matched','submodule'));
  assert.deepEqual(run(t,mod(root+'/tools/v2'),profile('tools/v2.1.0','tools/v2')),result(0,'matched','major-version-directory'));
});
test('distinguishes mismatched major, directory, and tag submodule prefix',t=>{
  assert.deepEqual(run(t,mod(),profile('v2.0.0')),result(1,'findings','root','MODULE_MAJOR_SUFFIX_MISMATCH'));
  assert.deepEqual(run(t,mod(root+'/v1'),profile('v1.0.0')),result(1,'findings','root','MODULE_MAJOR_SUFFIX_MISMATCH'));
  assert.deepEqual(run(t,mod(root+'/tool/v2'),profile('tool/v2/v2.0.0','tool/v2')),result(1,'findings','major-version-directory','TAG_SUBDIRECTORY_PREFIX_MISMATCH'));
  assert.deepEqual(run(t,mod(root+'/other/v2'),profile('tool/v2.0.0','tool')),result(1,'findings','submodule','MODULE_DIRECTORY_MISMATCH'));
});
test('legacy or atypical version forms are not accepted as releases',t=>{
  const u=code=>({status:1,state:'unsupported',findings:[{code}]});
  assert.deepEqual(run(t,mod('gopkg.in/sample.v2'),profile('v2.0.0','.', 'gopkg.in/sample')),u('UNSUPPORTED_GOPKG_IN_MODULE'));
  assert.deepEqual(run(t,mod(root+'/v02'),profile('v2.0.0')),u('UNSUPPORTED_VERSION_SUFFIX'));
  for(const tag of ['v2','v2.0.0+incompatible','v2.0.0-20261204010203-abcdefabcdef','v2.0.0-rc.00','v2.0.0-rc.lock','refs/tags/v2.0.0']){
    assert.deepEqual(run(t,mod(root+'/v2'),profile(tag)),u('UNSUPPORTED_VERSION_TAG'));
  }
});
test('malformed and ambiguous metadata reports a fixed invalid-input status',t=>{
  assert.deepEqual(run(t,mod()+mod(),profile('v1.0.0')),{status:2,code:'MODULE_DIRECTIVE_REQUIRED'});
  assert.deepEqual(run(t,mod(),profile('v1.0.0','sub/../other')),{status:2,code:'INVALID_RELEASE_PROFILE'});
  assert.deepEqual(run(t,mod(),'{"tag":"v1.0.0","ta\\u0067":"v1.0.1"}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'release-profile'});
  assert.deepEqual(run(t,'x'.repeat(65537),profile('v1.0.0')),{status:2,code:'INVALID_INPUT'});
});

test('rejects invalid module path elements in either module declaration or repository prefix',t=>{
  const cases=['.tools','tools.','NuL.docs','CoM9','tool~12.docs','tool~1'];
  for(const element of cases){
    const path=root+'/'+element;
    assert.deepEqual(run(t,mod(path),profile(element+'/v1.0.0',element)),
      {status:2,code:'UNSUPPORTED_MODULE_DIRECTIVE'});
    assert.deepEqual(run(t,mod(),profile('v1.0.0','.',path)),
      {status:2,code:'INVALID_RELEASE_PROFILE'});
  }
  assert.deepEqual(run(t,mod('-example.invalid/inert'),profile('v1.0.0')),
    {status:2,code:'UNSUPPORTED_MODULE_DIRECTIVE'});
});

test('uses distinct lexical rules for module paths and the saved directory and tag',t=>{
  const relative='tools~1';
  assert.deepEqual(run(t,mod(root+'/tools'),profile('tools/v1.0.0',relative)),
    result(1,'findings','submodule','MODULE_DIRECTORY_MISMATCH','TAG_SUBDIRECTORY_PREFIX_MISMATCH'));
  const valid='console-beta.com1';
  assert.deepEqual(run(t,mod(root+'/'+valid),profile(valid+'/v1.0.0',valid)),
    result(0,'matched','submodule'));
});

test('distinguishes a logical submodule named v2 from a physical major-version directory',t=>{
  const declared=mod(root+'/tools/v2/v2');
  assert.deepEqual(run(t,declared,profile('tools/v2/v2.0.0','tools/v2')),
    result(0,'matched','submodule'));
  assert.deepEqual(run(t,declared,profile('tools/v2/v2.0.0','tools/v2/v2')),
    result(0,'matched','major-version-directory'));
  assert.deepEqual(run(t,declared,profile('tools/v2.0.0','tools/v2')),
    result(1,'findings','submodule','TAG_SUBDIRECTORY_PREFIX_MISMATCH'));
});

test('rejects submodule tags with invalid Git reference components',t=>{
  for(const prefix of ['tools.lock','tools..beta','console~beta','outer/.tools','outer/tools.lock']){
    assert.deepEqual(run(t,mod(root+'/tools'),profile(prefix+'/v1.0.0','tools')),
      {status:1,state:'unsupported',findings:[{code:'UNSUPPORTED_VERSION_TAG'}]});
  }
  assert.deepEqual(run(t,mod(root+'/tools.lock'),profile('tools.lock/v1.0.0','tools.lock')),
    {status:1,state:'unsupported',findings:[{code:'UNSUPPORTED_VERSION_TAG'}]});
  assert.deepEqual(run(t,mod(root+'/tools.locked'),profile('tools.locked/v1.0.0','tools.locked')),
    result(0,'matched','submodule'));
});

test('applies Go pseudo-version shapes without assuming an abbreviated Git hash',t=>{
  const stamp='20261204010203';
  const fullRevision='0123456789012345678901234567890123456789';
  const unsupported={status:1,state:'unsupported',findings:[{code:'UNSUPPORTED_VERSION_TAG'}]};
  for(const tag of [
    'v1.0.0-'+stamp+'-'+fullRevision,
    'v1.0.0-'+stamp+'-A1',
    'v1.2.3-0.'+stamp+'-HgR23',
    'v1.2.3-rc.1.0.'+stamp+'-nonhex',
    'v1.2.3-rc.1.0.'+stamp+'-nonhex+incompatible',
  ]){
    assert.deepEqual(run(t,mod(),profile(tag)),unsupported);
  }
  for(const tag of ['v1.2.3-'+stamp+'-abcdefabcdef','v1.2.3-rc.'+stamp+'-abcdefabcdef']){
    assert.deepEqual(run(t,mod(),profile(tag)),result(0,'matched','root'));
  }
});
