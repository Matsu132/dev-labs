import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const root='sample-1.0.dist-info/';
const file=(path,kind='file')=>({path,kind});
const saved=(...members)=>({metadataPath:root+'METADATA',members:[file(root+'METADATA'),...members]});
const license=(path,kind)=>file(root+'licenses/'+path,kind);
function run(t,metadata,inventory){
  const dir=mkdtempSync(join(tmpdir(),'wheel-license-metadata-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'METADATA'),b=join(dir,'inventory.json');
  writeFileSync(a,metadata);
  writeFileSync(b,typeof inventory==='string'?inventory:JSON.stringify(inventory));
  const r=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for (const redacted of [root,dir,'copied.txt','third-party/NOTICE.txt']) assert.ok(!r.stdout.includes(redacted));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('matches multi-use and nested paths; ignores the description body and other headers',t=>{
  const m='metadata-version: 2.5\r\nSummary: inert\r\n continuation\r\nLICENSE-FILE: LICENSE\r\nLicense-File: third-party/NOTICE.txt\r\n\r\nLicense-File: ignored.txt\r\n';
  assert.deepEqual(run(t,m,saved(license('LICENSE'),license('third-party/NOTICE.txt'),file(root+'licenses/','directory'))),
    {status:0,state:'matched',declarationsChecked:2,findings:[]});
});
test('distinguishes missing, duplicate declarations, duplicate members and member type',t=>{
  const m='Metadata-Version: 2.4\nLicense-File: absent\nLicense-File: copied.txt\nLicense-File: copied.txt\nLicense-File: Link\nLicense-File: Dir\n';
  const list=saved(license('copied.txt'),license('copied.txt'),license('Link','symlink'),license('Dir/','directory'),file('another-1.dist-info/licenses/absent'));
  assert.deepEqual(run(t,m,list),{status:1,state:'findings',declarationsChecked:4,findings:[
    {code:'LICENSE_FILE_MISSING',line:2},
    {code:'LICENSE_FILE_MEMBER_DUPLICATE',line:3,firstIndex:1,duplicateIndex:2},
    {code:'DUPLICATE_LICENSE_FILE_DECLARATION',line:4,firstLine:3},
    {code:'LICENSE_FILE_MEMBER_NOT_REGULAR',line:5,index:3},
    {code:'LICENSE_FILE_MEMBER_NOT_REGULAR',line:6,index:4}
  ]});
});
test('explicitly reports older versions and absent declarations as not applicable',t=>{
  for (const m of ['Metadata-Version: 2.3\nLicense-File: absent\n','Metadata-Version: 1.2\n']) {
    assert.deepEqual(run(t,m,saved()),{status:0,state:'not-applicable',reason:'LEGACY_METADATA_VERSION',findings:[]});
  }
  assert.deepEqual(run(t,'Metadata-Version: 2.4\n\nLicense-File: absent',saved()),{status:0,state:'not-applicable',reason:'NO_LICENSE_FILE_DECLARATIONS',findings:[]});
});
test('refuses unsupported or ambiguous header/inventory evidence without reading any member',t=>{
  assert.deepEqual(run(t,'Metadata-Version: 2.4\nMetadata-Version: 2.5\n',saved()),{status:2,code:'DUPLICATE_METADATA_VERSION'});
  assert.deepEqual(run(t,'Metadata-Version: 2.4\nLicense-File: line\n continued\n',saved()),{status:2,code:'UNSUPPORTED_FOLDED_HEADER',line:3});
  assert.deepEqual(run(t,'Metadata-Version: 2.4\n',saved(file(root+'METADATA'))),{status:2,code:'METADATA_MEMBER_UNCONFIRMED'});
  assert.deepEqual(run(t,'Metadata-Version: 2.4\nLicense-File: ./LICENSE\n',saved()),{status:1,state:'findings',declarationsChecked:0,findings:[{code:'INVALID_LICENSE_FILE_PATH',line:2}]});
});
test('refuses oversized, non-UTF-8 and duplicate-key input',t=>{
  assert.deepEqual(run(t,'a'.repeat(262145),saved()),{status:2,code:'INVALID_INPUT'});
  assert.deepEqual(run(t,Buffer.from([255]),saved()),{status:2,code:'INVALID_INPUT'});
  assert.deepEqual(run(t,'Metadata-Version: 2.4\n','{"members":[],"member\\u0073":[]}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'inventory'});
});

test('preserves trailing spaces in declared names, unlike metadata version whitespace', t => {
  const m='Metadata-Version: 2.4  \r\nLicense-File: notice.txt \r\n';
  assert.deepEqual(run(t,m,saved(license('notice.txt '))),{status:0,state:'matched',declarationsChecked:1,findings:[]});
  assert.deepEqual(run(t,m,saved(license('notice.txt'))),{status:1,state:'findings',declarationsChecked:1,findings:[
    {code:'LICENSE_FILE_MISSING',line:2}
  ]});
});
test('does not interpret future metadata major versions as the current profile', t => {
  const covered=saved(license('LICENSE'));
  assert.deepEqual(run(t,'Metadata-Version: 3.0\nLicense-File: LICENSE\n',covered),{status:2,code:'UNSUPPORTED_METADATA_MAJOR'});
  assert.deepEqual(run(t,'Metadata-Version: 3.0\n',saved()),{status:2,code:'UNSUPPORTED_METADATA_MAJOR'});
  assert.deepEqual(run(t,'Metadata-Version: 2.6\nLicense-File: LICENSE\n',covered),{status:0,state:'matched',declarationsChecked:1,findings:[]});
});
