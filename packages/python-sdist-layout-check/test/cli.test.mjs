import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const root='synthetic_mcp-1.2';
const m=(path,kind='file')=>({path,kind});
const complete=(r=root)=>[m(r+'/PKG-INFO'),m(r+'/pyproject.toml')];
const snap=(members=complete())=>({format:'modern',filename:root+'.tar.gz',members});
const info='Metadata-Version: 2.2\nName: Synthetic-MCP\nVersion: 1.2\n';
function run(t,s,i=info){
  const dir=mkdtempSync(join(tmpdir(),'sdist-layout-cli-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'snapshot.json'),b=join(dir,'PKG-INFO');
  writeFileSync(a,typeof s==='string'?s:JSON.stringify(s)); writeFileSync(b,i);
  const r=spawnSync(process.execPath,[cli,a,b],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  assert.ok(!r.stdout.includes(root)&&!r.stdout.includes(dir));
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('matches normalized names, numeric version and a sole root even without a directory marker',t=>{
  const ok={status:0,state:'matched',findings:[]};
  assert.deepEqual(run(t,snap()),ok);
  assert.deepEqual(run(t,snap([...complete(),m(root+'/','directory')]),info.replaceAll('\n','\r\n')+'\r\nName: ignored\r\n'),ok);
});
test('distinguishes wrong root, multiple roots and top-level file entries',t=>{
  assert.deepEqual(run(t,snap(complete('other-root'))),{status:1,state:'findings',findings:[
    {code:'TOP_LEVEL_ROOT_MISMATCH'},
    {code:'REQUIRED_ROOT_MEMBER_MISSING',member:'PKG-INFO'},{code:'REQUIRED_ROOT_MEMBER_MISSING',member:'pyproject.toml'}
  ]});
  assert.deepEqual(run(t,snap([...complete(),m('extra-file')])),{status:1,state:'findings',findings:[
    {code:'MULTIPLE_TOP_LEVEL_ROOTS',count:2},{code:'TOP_LEVEL_MEMBER_NOT_DIRECTORY',index:2}
  ]});
});
test('checks identity mismatches, duplicate members and regular file evidence',t=>{
  const i=info.replace('Synthetic-MCP','Different').replace('Version: 1.2','Version: 1.3');
  const s=snap([m(root+'/PKG-INFO'),m(root+'/PKG-INFO'),m(root+'/pyproject.toml','symlink')]);
  assert.deepEqual(run(t,s,i),{status:1,state:'findings',findings:[
    {code:'FILENAME_NAME_MISMATCH'},{code:'FILENAME_VERSION_MISMATCH'},
    {code:'REQUIRED_ROOT_MEMBER_DUPLICATE',member:'PKG-INFO',indexes:[0,1]},
    {code:'REQUIRED_ROOT_MEMBER_NOT_FILE',member:'pyproject.toml',index:2}
  ]});
});
test('only explicit legacy formats are not applicable, and malformed data does not pass',t=>{
  const legacy={format:'legacy',filename:'old.zip',members:[]};
  assert.deepEqual(run(t,legacy,''),{status:0,state:'not-applicable',reason:'DECLARED_LEGACY_SDIST',findings:[]});
  assert.deepEqual(run(t,snap(),info.replace('2.2','2.1')),{status:2,code:'PKG_INFO_METADATA_TOO_OLD'});
  assert.deepEqual(run(t,{...snap(),filename:'sample-1.0rc1.tar.gz'}),{status:2,code:'UNSUPPORTED_MODERN_SDIST_FILENAME'});
  assert.deepEqual(run(t,snap(),info+'NAME: Duplicate\n'),{status:2,code:'DUPLICATE_PKG_INFO_IDENTITY_HEADER',line:4});
  assert.deepEqual(run(t,'{"members":[],"member\\u0073":[]}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'snapshot'});
});
