import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {checkBundle, MAX_FILE_BYTES} from '../check.mjs';

const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const example = name => fileURLToPath(new URL('../examples/'+name+'.json',import.meta.url));
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const good = {
  manifest_version:'0.4',name:'example',description:'example',version:'1.0.0',author:{name:'Example'},
  server:{type:'uv',entry_point:'server/main.py'},
};
const refs = key => '$' + '{user_config.' + key + '}';
const option = (type = 'string') => ({type,title:'Fixture',description:'Fixture'});

test('actual CLI verifies the saved manifest and listing, and supports a host-managed UV declaration', () => {
  const r = run(example('manifest'),example('files'));
  assert.equal(r.status,0,r.stderr);
  assert.deepEqual(JSON.parse(r.stdout),{findings:[]});
  assert.deepEqual(checkBundle(good,['server/main.py']),[]);
  assert.deepEqual(checkBundle({...good,manifest_version:undefined,dxt_version:'0.4'},['server/main.py']).map(f=>f.code),['MANIFEST_VERSION']);
});

test('actual CLI reports redacted manifest, path, reference, credential-policy, and tool findings', () => {
  const r = run('--require-tool-descriptions',example('invalid-manifest'),example('files'));
  assert.equal(r.status,1,r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).findings,[
    {code:'MANIFEST_VERSION',path:'/manifest/manifest_version'},
    {code:'AUTHOR_NAME',path:'/manifest/author/name'},
    {code:'USER_CONFIG_TYPE',path:'/manifest/user_config/0/type'},
    {code:'USER_CONFIG_SENSITIVE',path:'/manifest/user_config/0/sensitive'},
    {code:'SERVER_TYPE',path:'/manifest/server/type'},
    {code:'SERVER_ENTRY_PATH',path:'/manifest/server/entry_point'},
    {code:'USER_CONFIG_REFERENCE_UNDECLARED',path:'/manifest/server/mcp_config/env/0'},
    {code:'USER_CONFIG_UNUSED',path:'/manifest/user_config/0'},
    {code:'TOOL_NAME',path:'/manifest/tools/0/name'},
    {code:'TOOL_DESCRIPTION',path:'/manifest/tools/1/description'},
  ]);
  assert.doesNotMatch(r.stdout,/MARKER_UNDECLARED|PRIVATE-SYNTHETIC-DEFAULT|api_key|synthetic-file/);
  const normal = run(example('invalid-manifest'),example('files'));
  assert.equal(JSON.parse(normal.stdout).findings.some(f=>f.code==='TOOL_DESCRIPTION'),false);
});

test('checks literal command, args, env and platform override references without expanding or disclosing them', () => {
  const m = {...good,user_config:{example_token:{...option(),sensitive:true}, label:option()},server:{
    ...good.server,mcp_config:{command:refs('label'),args:[refs('missing-one')],env:{PRIVATE_MARKER:refs('missing-two')},
      platform_overrides:{win32:{args:[refs('example_token')]}}},
  }};
  assert.deepEqual(checkBundle(m,['server/main.py']),[
    {code:'USER_CONFIG_REFERENCE_UNDECLARED',path:'/manifest/server/mcp_config/args/0'},
    {code:'USER_CONFIG_REFERENCE_UNDECLARED',path:'/manifest/server/mcp_config/env/0'},
  ]);
});

test('distinguishes missing required fields, unsafe archive names, and absent entries', () => {
  assert.deepEqual(checkBundle({},[]).map(f=>f.code),[
    'MANIFEST_VERSION','MANIFEST_REQUIRED_TEXT','MANIFEST_REQUIRED_TEXT','MANIFEST_REQUIRED_TEXT','AUTHOR_NAME','SERVER_OBJECT',
  ]);
  assert.deepEqual(checkBundle(good,['other-file','../synthetic']),[
    {code:'FILE_LIST_PATH',path:'/files/1'},
    {code:'SERVER_ENTRY_NOT_LISTED',path:'/manifest/server/entry_point'},
  ]);
  const {manifest_version,...legacy} = good;
  assert.deepEqual(checkBundle({...legacy,dxt_version:manifest_version},['./server/main.py']),[]);
});

test('actual CLI bounds and redacts invalid local input', t => {
  const dir = mkdtempSync(join(tmpdir(),'mcpb-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const listing=join(dir,'PRIVATE-LIST-NAME.json');
  writeFileSync(listing,'[]'+' '.repeat(MAX_FILE_BYTES-1));
  const over=run(example('manifest'),listing);
  writeFileSync(listing,'PRIVATE-NOT-JSON');
  for(const [result,code] of [[over,'INPUT_TOO_LARGE'],[run(example('manifest'),listing),'INPUT_JSON'],
    [run(example('manifest'),listing+'-absent'),'INPUT_READ'],[run(),'INPUT_ARGUMENTS']]){
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.equal(result.stderr,JSON.stringify({code})+'\n');
  }
});
