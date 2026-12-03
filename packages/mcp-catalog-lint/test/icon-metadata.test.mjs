import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';
import {lintCatalog} from '../dist/lint.js';

const catalog = {
  tools:[{name:'tool',inputSchema:{type:'object'},icons:[{src:'local-synthetic',sizes:['any','48x48','64X32'],theme:'light'}]}],
  resources:[{name:'resource',uri:'fixture://resource',icons:[{src:'synthetic-resource-icon',theme:'dark'}]}],
  prompts:[{name:'prompt',icons:[{src:'synthetic-prompt-icon',sizes:[]}]}],
  resourceTemplates:[{name:'template',uriTemplate:'fixture://template/{id}',icons:[]}],
};

test('valid icon metadata in every catalog group does not require fetching or MIME inspection', () => {
  assert.deepEqual(lintCatalog(catalog,'legacy',{checkIcons:true}),[]);
});

test('icon metadata checks are opt-in and return fixed, values-free paths', () => {
  const bad = {
    ...catalog,
    tools:[{...catalog.tools[0],icons:[null,{src:' ',theme:'synthetic-theme-secret',sizes:['0x4','48x48\n','bad-dimensions']},{src:'synthetic-source',sizes:null}]}],
    resources:[{...catalog.resources[0],icons:null}],
  };
  assert.deepEqual(lintCatalog(bad),[]);
  const findings = lintCatalog(bad,'legacy',{checkIcons:true});
  assert.deepEqual(findings.map(f=>[f.code,f.path]),[
    ['ICON_OBJECT','$.tools[0].icons[0]'],
    ['ICON_SRC','$.tools[0].icons[1].src'],
    ['ICON_THEME','$.tools[0].icons[1].theme'],
    ['ICON_SIZE','$.tools[0].icons[1].sizes[0]'],
    ['ICON_SIZE','$.tools[0].icons[1].sizes[1]'],
    ['ICON_SIZE','$.tools[0].icons[1].sizes[2]'],
    ['ICON_SIZES','$.tools[0].icons[2].sizes'],
    ['ICONS_ARRAY','$.resources[0].icons'],
  ]);
  assert.doesNotMatch(JSON.stringify(findings),/synthetic-theme-secret|synthetic-source|bad-dimensions/);
});

test('compiled CLI runs optional icon checks for a saved local Inspector result', () => {
  const cli=fileURLToPath(new URL('../dist/cli.js', import.meta.url));
  const manifest={resourceTemplates:[{...catalog.resourceTemplates[0],icons:[{src:'synthetic-template-icon',theme:'invalid'}]}]};
  const run=(...opts)=>spawnSync(process.execPath,[cli,'--input-format','inspector-json','--format','json',...opts,'-'],{
    input:JSON.stringify({result:manifest}),encoding:'utf8',timeout:5000,
  });
  assert.equal(run().status,0);
  const result=run('--check-icons');
  assert.equal(result.status,1,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(f=>[f.code,f.path]),[
    ['ICON_THEME','$.resourceTemplates[0].icons[0].theme'],
  ]);
  assert.equal(run('--check-icons','--check-icons').status,2);
});
