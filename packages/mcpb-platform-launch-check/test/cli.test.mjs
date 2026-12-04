import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const token=(name)=>'$'+'{'+name+'}';
const shell={manifest_version:'0.4',server:{type:'binary',mcp_config:{command:'server/inert',args:['./settings/base.json']}}};
function matrix(...platforms){return {platforms};}
function run(t,manifest,files,os){
  const dir=mkdtempSync(join(tmpdir(),'mcpb-launch-cli-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const args=[manifest,files,os].map((x,i)=>{
    const path=join(dir,'fixture'+i);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for (const raw of ['server/inert','settings/base.json','fiction-var',dir]) assert.ok(!r.stdout.includes(raw));
  return {status:r.status,...JSON.parse(r.stdout)};
}
const row=(osIndex,mode,commandSource,argsSource)=>({osIndex,mode,commandSource,argsSource});
test('reports independent member overrides and base fallback on explicit synthetic OS matrix',t=>{
  const m=structuredClone(shell);
  m.server.mcp_config.platform_overrides={win32:{command:'server/inert.exe'},darwin:{args:[token('__dirname')+'/settings/mac.json']}};
  const files=['server/inert','server/inert.exe','settings/base.json','settings/mac.json'];
  assert.deepEqual(run(t,m,files,matrix('win32','darwin','linux')),{status:0,outcomes:[
    row(0,'override','override','base'),row(1,'override','base','override'),row(2,'base-fallback','base','base')
  ],findings:[]});
});
test('empty override argument list replaces base; missing Windows inventory path is explicit',t=>{
  const m=structuredClone(shell);
  m.server.mcp_config.platform_overrides={win32:{command:'server/inert.exe',args:[]}};
  assert.deepEqual(run(t,m,['server/inert'],matrix('win32')),{status:1,outcomes:[row(0,'override','override','override')],
    findings:[{code:'BUNDLE_TARGET_MISSING',osIndex:0,field:'command'}]});
});
test('does not expand unknown placeholders or infer Windows suffix',t=>{
  const m=structuredClone(shell);
  m.server.mcp_config.args=[token('fiction-var')+'/demo.json',token('__dirname')+'/'+token('fiction-var')];
  assert.deepEqual(run(t,m,['server/inert.exe'],matrix('win32')),{status:1,outcomes:[row(0,'base-fallback','base','base')],findings:[
    {code:'WINDOWS_SUFFIX_UNCONFIRMED',osIndex:0,field:'command'},
    {code:'PLACEHOLDER_UNCONFIRMED',osIndex:0,field:'args',argIndex:0},
    {code:'PLACEHOLDER_UNCONFIRMED',osIndex:0,field:'args',argIndex:1}
  ]});
});
test('reports unchecked host runtimes without treating them as artifact file paths',t=>{
  const m=structuredClone(shell);
  m.server.type='node';
  m.server.mcp_config.command='node';
  assert.deepEqual(run(t,m,['settings/base.json'],matrix('linux')),{status:0,
    outcomes:[{...row(0,'base-fallback','base','base'),externalCommandUnchecked:true}],findings:[]});
  assert.deepEqual(run(t,{manifest_version:'0.4',server:{type:'uv'}},[],matrix('linux')),{status:1,
    outcomes:[],findings:[{code:'HOST_MANAGED_LAUNCH_UNCHECKED'}]});
});
test('unsupported configuration and malformed input never silently pass',t=>{
  const m=structuredClone(shell);
  m.server.mcp_config.platform_overrides={win32:{settings:[]}};
  assert.deepEqual(run(t,m,[],matrix('win32')),{status:1,outcomes:[],findings:[{code:'UNSUPPORTED_PLATFORM_OVERRIDE',osIndex:0}]});
  assert.deepEqual(run(t,m,[],matrix('linux','linux')),{status:2,code:'INVALID_OS_MATRIX'});
  assert.deepEqual(run(t,m,['a','a'],matrix('linux')),{status:2,code:'INVALID_INVENTORY_PATH',index:1});
  assert.deepEqual(run(t,m,[], '{"platforms":[],"platform\\u0073":[]}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'matrix'});
  assert.deepEqual(run(t,m,'x'.repeat(262145),matrix('linux')),{status:2,code:'INVALID_INPUT'});
});
