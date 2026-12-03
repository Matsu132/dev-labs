import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {MAX_MANIFEST_BYTES} from '../check.mjs';

const cli = fileURLToPath(new URL('../cli.mjs',import.meta.url));
const marketExample = fileURLToPath(new URL('../examples/marketplace/',import.meta.url));
const run = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const decode = (result,status) => {
  assert.equal(result.status,status,String(result.error)+' '+result.stderr);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout).findings;
};

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(),'plugin-check-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return root;
}
function writeManifest(directory,file,value) {
  const dir = join(directory,'.claude-plugin');
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,file),JSON.stringify(value));
}

test('actual CLI verifies a local marketplace and explicitly opted-in repository profile', () => {
  assert.deepEqual(decode(run('--repo-profile','--marketplace',marketExample,join(marketExample,'plugins/sample-tools')),0),[]);
});

test('default respects optional version and directory names; repository profile flags them', t => {
  const root = sandbox(t);
  assert.deepEqual(decode(run(root),1),[{code:'PLUGIN_MANIFEST_MISSING',path:'/plugin'}]);
  writeManifest(root,'plugin.json',{name:'different-valid-name',skills:'.',hooks:{},mcpServers:{}});
  assert.deepEqual(decode(run(root),0),[]);
  assert.deepEqual(decode(run('--repo-profile',root),1),[
    {code:'PLUGIN_NAME_DIRECTORY',path:'/plugin/name'},
    {code:'PLUGIN_VERSION_REQUIRED',path:'/plugin/version'},
  ]);
  writeFileSync(join(root,'.claude-plugin/plugin.json'),'PRIVATE-MANIFEST-MARKER');
  assert.deepEqual(decode(run(root),1),[{code:'PLUGIN_MANIFEST_INVALID',path:'/plugin'}]);
});

test('references are bounded, redacted and never follow component symlinks or escaping paths', t => {
  const root = sandbox(t);
  const plugin = join(root,'plugin');
  const other = join(root,'outside');
  mkdirSync(other);
  mkdirSync(plugin);
  symlinkSync(other,join(plugin,'PRIVATE-LINK'),process.platform==='win32'?'junction':'dir');
  writeManifest(plugin,'plugin.json',{
    name:'plugin',
    skills:['./PRIVATE-MISSING'],
    commands:{'PRIVATE-KEY':{source:'./PRIVATE-LINK/command.md'}},
    agents:'./../outside/input.md',
    hooks:['./missing.json',{}],
    mcpServers:'./../outside/servers.json',
  });
  const result = run(plugin);
  assert.deepEqual(decode(result,1),[
    {code:'COMPONENT_PATH_MISSING',path:'/plugin/skills/0'},
    {code:'COMPONENT_PATH_SYMLINK',path:'/plugin/commands/0/source'},
    {code:'COMPONENT_PATH_ESCAPE',path:'/plugin/agents'},
    {code:'COMPONENT_PATH_MISSING',path:'/plugin/hooks/0'},
    {code:'COMPONENT_PATH_ESCAPE',path:'/plugin/mcpServers'},
  ]);
  assert.doesNotMatch(result.stdout,/PRIVATE-|outside|missing\.json/);
});

test('marketplace validates local source directories and manifest name, not remote entries', t => {
  const market = sandbox(t);
  const plugin = join(market,'local');
  writeManifest(plugin,'plugin.json',{name:'local'});
  mkdirSync(join(market,'inline'));
  writeManifest(market,'marketplace.json',{name:'example-market',owner:{name:'Synthetic owner'},plugins:[
    {name:'wrong-name',source:'./local'},
    {name:'missing',source:'./PRIVATE-MISSING'},
    {name:'outside',source:'./../PRIVATE-OUTSIDE'},
    {name:'inline',source:'./inline'},
    {name:'external',source:{source:'github',repo:'synthetic/example'}},
  ]});
  assert.deepEqual(decode(run(plugin,'--marketplace',market),1),[
    {code:'MARKETPLACE_PLUGIN_NAME',path:'/marketplace/plugins/0/manifest/name'},
    {code:'MARKETPLACE_SOURCE_MISSING',path:'/marketplace/plugins/1/source'},
    {code:'MARKETPLACE_SOURCE_ESCAPE',path:'/marketplace/plugins/2/source'},
  ]);
});

test('manifest byte cap and symlink checks fail without echoing data or paths', t => {
  const root = sandbox(t);
  writeManifest(root,'plugin.json',{name:'test-name'});
  const p = join(root,'.claude-plugin/plugin.json');
  const body = '{"name":"test-name"}';
  writeFileSync(p,body + ' '.repeat(MAX_MANIFEST_BYTES-Buffer.byteLength(body)));
  assert.deepEqual(decode(run(root),0),[]);
  writeFileSync(p,body + ' '.repeat(MAX_MANIFEST_BYTES+1-Buffer.byteLength(body)));
  assert.deepEqual(decode(run(root),1),[{code:'PLUGIN_MANIFEST_TOO_LARGE',path:'/plugin'}]);
  const adjacent = join(root,'PRIVATE-HIDDEN.json');
  writeFileSync(adjacent,'{"name":"ignored-target"}');
  rmSync(p);
  symlinkSync(adjacent,p,'file');
  assert.deepEqual(decode(run(root),1),[{code:'PLUGIN_MANIFEST_SYMLINK',path:'/plugin'}]);
  const bad = run('--marketplace');
  assert.equal(bad.status,2);
  assert.equal(bad.stderr,'{"code":"INPUT_ARGUMENTS"}\n');
});

test('existing declared component files and directories are accepted without opening contents', t => {
  const root = sandbox(t);
  const componentDir = join(root,'components');
  mkdirSync(componentDir);
  for(const file of ['agent.md','about.md','hooks.json','mcp.json']){
    writeFileSync(join(componentDir,file),'SYNTHETIC-COMPONENT-NOT-PARSED');
  }
  writeManifest(root,'plugin.json',{
    name:'sample',
    skills:'./components',
    commands:{about:{source:'./components/about.md'}},
    agents:['./components/agent.md'],
    hooks:['./components/hooks.json',{}],
    mcpServers:['./components/mcp.json',{}],
  });
  assert.deepEqual(decode(run(root),0),[]);
});

test('actual CLI requires a named marketplace owner and redacts owner values', t => {
  const market = sandbox(t);
  const local = join(market,'sample');
  writeManifest(local,'plugin.json',{name:'sample'});
  for(const fixture of [{},{owner:'PRIVATE-OWNER-MARKER'},{owner:{}},{owner:{name:' '}}]){
    writeManifest(market,'marketplace.json',{name:'test-market',plugins:[],...fixture});
    assert.deepEqual(decode(run(local,'--marketplace',market),1),[
      {code:'MARKETPLACE_OWNER_NAME',path:'/marketplace/owner/name'},
    ]);
  }
});

test('actual CLI validates HTTPS MCP bundle references without retrieving them', t => {
  const root=sandbox(t);
  writeManifest(root,'plugin.json',{name:'sample',mcpServers:[
    'https://fixture.example.invalid/example.mcpb',
    'https://fixture.example.invalid/example.dxt?download=1',
    'https://',
    'https:///fixture.example.invalid/example.mcpb',
    'https://fixture.example.invalid:bad/example.mcpb',
    'https://fixture.example.invalid/PRIVATE-URL-MARKER.json',
    'https://fixture.example.invalid/file.json?name=example.mcpb',
    'https://fixture.example.invalid/%zz.mcpb',
  ]});
  const result=run(root);
  assert.deepEqual(decode(result,1),[2,3,4,5,6,7].map(i=>({code:'MCP_BUNDLE_URL',path:'/plugin/mcpServers/'+i})));
  assert.doesNotMatch(result.stdout,/PRIVATE-URL-MARKER|example\.invalid/);
});

test('actual CLI reports only conflicting component fields on strict-false local entries with a manifest', t => {
  const market = sandbox(t);
  const local = join(market,'sample');
  mkdirSync(join(market,'manifestless'));
  writeManifest(local,'plugin.json',{name:'sample'});
  const commands = {example:{content:'PRIVATE-CONFLICT-MARKER'}};
  writeManifest(market,'marketplace.json',{name:'test-market',owner:{name:'Owner'},plugins:[
    {name:'sample',source:'./sample',strict:false,commands,agents:['./not-inspected.md'],
      skills:[],hooks:{},outputStyles:[],themes:[],mcpServers:{}},
    {name:'sample',source:'./sample',strict:true,commands},
    {name:'sample',source:'./sample',commands},
    {name:'manifestless',source:'./manifestless',strict:false,commands},
    {name:'sample',source:'./sample',strict:false,mcpServers:{}},
    {name:'external',source:{source:'github',repo:'synthetic/example'},strict:false,commands},
  ]});
  const result = run(local,'--marketplace',market);
  assert.deepEqual(decode(result,1),['commands','agents','skills','hooks','outputStyles','themes'].map(key=>({
    code:'MARKETPLACE_MANIFEST_CONFLICT',path:'/marketplace/plugins/0/'+key,
  })));
  assert.doesNotMatch(result.stdout,/PRIVATE-CONFLICT-MARKER|not-inspected/);
});

test('actual CLI only permits inline hook objects for local marketplace entries without a manifest', t => {
  const market = sandbox(t);
  const local = join(market,'sample');
  const manifestless = join(market,'manifestless');
  mkdirSync(manifestless);
  writeManifest(local,'plugin.json',{name:'sample'});
  for (const dir of [local,manifestless]) writeFileSync(join(dir,'hooks.json'),'PRIVATE-HOOKS-UNREAD');
  writeManifest(market,'marketplace.json',{name:'test-market',owner:{name:'Owner'},plugins:[
    {name:'manifestless',source:'./manifestless',hooks:'./hooks.json'},
    {name:'manifestless',source:'./manifestless',strict:false,hooks:[{}]},
    {name:'manifestless',source:'./manifestless',hooks:null},
    {name:'manifestless',source:'./manifestless',strict:false,hooks:{}},
    {name:'manifestless',source:'./manifestless'},
    {name:'sample',source:'./sample',hooks:'./hooks.json'},
    {name:'external',source:{source:'github',repo:'synthetic/example'},hooks:'./hooks.json'},
  ]});
  const result = run(local,'--marketplace',market);
  assert.deepEqual(decode(result,1),[0,1,2].map(i=>({
    code:'MARKETPLACE_HOOKS_INLINE_OBJECT',path:'/marketplace/plugins/'+i+'/hooks',
  })));
  assert.doesNotMatch(result.stdout,/PRIVATE-HOOKS-UNREAD|hooks\.json/);
});
