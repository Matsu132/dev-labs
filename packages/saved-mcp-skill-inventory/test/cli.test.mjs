import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
function run(t, kind, snapshot) {
  const dir = mkdtempSync(join(tmpdir(), 'devlabs-inventory-'));
  t.after(() => rmSync(dir,{force:true,recursive:true}));
  const path = join(dir,'snapshot.json');
  writeFileSync(path,JSON.stringify(snapshot));
  const result = spawnSync(process.execPath,[cli,kind,path],{encoding:'utf8',timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  return {status:result.status, ...JSON.parse(result.stdout)};
}

test('compare matching recorded conditions, ignoring tool order and sorting changes',t=>{
  const before={condition:'sample-a',tools:['q','b','a']};
  assert.deepEqual(run(t,'mcp-tools',{before,after:{condition:'sample-a',tools:['a','b','q']}}),
    {status:0,code:'COMPARED',added:[],removed:[]});
  assert.deepEqual(run(t,'mcp-tools',{before,after:{condition:'sample-a',tools:['q','z','c']}}),
    {status:1,code:'COMPARED',added:['c','z'],removed:['a','b']});
});

test('separate different labels from unrecorded conditions and invalid inventories',t=>{
  const before={condition:'sample-a',tools:[]};
  assert.deepEqual(run(t,'mcp-tools',{before,after:{condition:'sample-b',tools:[]}}),
    {status:1,code:'CONDITION_DIFFERENT'});
  assert.deepEqual(run(t,'mcp-tools',{before,after:{tools:[]}}),
    {status:1,code:'CONDITION_UNRECORDED'});
  assert.deepEqual(run(t,'mcp-tools',{before,after:{condition:'sample-a',tools:['q','q']}}),
    {status:2,code:'INVALID_INPUT'});
});

test('report the same install-namespace key differently for installed and source snapshots',t=>{
  const metadata={'github-tree-sha':'sample-value-that-should-not-be-printed',author:'sample'};
  assert.deepEqual(run(t,'skill-metadata',{kind:'source',metadata}),
    {status:1,code:'REVIEW_INSTALL_METADATA',count:1});
  assert.deepEqual(run(t,'skill-metadata',{kind:'installed',metadata}),
    {status:0,code:'KEEP_INSTALL_METADATA',count:1});
  assert.deepEqual(run(t,'skill-metadata',{kind:'source',metadata:{author:'sample'}}),
    {status:0,code:'NO_INSTALL_METADATA',count:0});
});

test('validate VS Code Skill declarations against inventory, not the filesystem',t=>{
  const root='skills/example';
  const files=[{path:root+'/SKILL.md',name:'example'},{path:'skills/draft/SKILL.md',name:'other'}];
  const chatSkills=['./'+root+'/SKILL.md',root+'/example.md','skills/missing/SKILL.md',
    'skills/draft/SKILL.md',root+'/SKILL.md'].map(path=>({path}));
  assert.deepEqual(run(t,'vscode-contributions',{contributes:{chatSkills:[chatSkills[0]]},files}),
    {status:0,code:'CHECKED',findings:[]});
  assert.deepEqual(run(t,'vscode-contributions',{contributes:{chatSkills},files}),
    {status:1,code:'CHECKED',findings:[
      {index:1,code:'INVALID_SKILL_PATH'},{index:2,code:'MISSING_SKILL_FILE'},
      {index:3,code:'SKILL_NAME_MISMATCH'},{index:4,code:'DUPLICATE_CONTRIBUTION'}]});
});
