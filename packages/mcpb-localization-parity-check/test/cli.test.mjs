import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const token='$'+'{locale}';
const manifest={manifest_version:'0.4',localization:{resources:'i18n/'+token+'.json',default_locale:'en-US'},
  tools:[{name:'fiction-tool',description:'base'}],prompts:[{name:'fiction-prompt',description:'base'}]};
const row=(locale,overrides={},resourcePath='i18n/'+locale+'.json')=>({locale,resourcePath,overrides});
const tr=(name)=>({name,description:'合成テキスト'});
function run(t,m,r){
  const dir=mkdtempSync(join(tmpdir(),'mcpb-locale-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const args=[m,r].map((x,i)=>{
    const path=join(dir,'fixture'+i);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const p=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(p.stderr,'');
  for (const raw of ['合成テキスト','fiction-tool','i18n/',dir]) assert.ok(!p.stdout.includes(raw));
  return {status:p.status,...JSON.parse(p.stdout)};
}
test('permits partial localization and documented omitted settings',t=>{
  assert.deepEqual(run(t,manifest,{locales:[row('ja-JP',{tools:[tr('fiction-tool')]}),row('zh-Hans',{display_name:'合成テキスト'})]}),
    {status:0,localesChecked:2,findings:[]});
  const defaultConfig={...manifest,localization:{}};
  assert.deepEqual(run(t,defaultConfig,{locales:[row('fr',{},'mcpb-resources/fr.json')]}),{status:0,localesChecked:1,findings:[]});
});
test('distinguishes duplicate alias, repeated path and wrong literal resource name',t=>{
  const rows=[row('ja-JP'),row('JA-jp',{},'i18n/ja-JP.json')];
  assert.deepEqual(run(t,manifest,{locales:rows}),{status:1,localesChecked:2,findings:[
    {code:'DUPLICATE_LOCALE',localeIndex:1,firstLocaleIndex:0},
    {code:'DUPLICATE_RESOURCE_PATH',localeIndex:1,firstLocaleIndex:0},
    {code:'RESOURCE_PATH_MISMATCH',localeIndex:1}
  ]});
});
test('checks exact declared names independently for tools and prompts',t=>{
  const rows=[row('fr',{tools:[tr('fiction-prompt'),tr('fiction-prompt')],prompts:[tr('fiction-prompt')]})];
  assert.deepEqual(run(t,manifest,{locales:rows}),{status:1,localesChecked:1,findings:[
    {code:'ORPHAN_TRANSLATED_DECLARATION',group:'tools',index:0,localeIndex:0},
    {code:'DUPLICATE_TRANSLATED_DECLARATION',group:'tools',index:1,localeIndex:0,firstIndex:0}
  ]});
});
test('reports unsupported tag, redundant default and invalid or out-of-profile overrides',t=>{
  const rows=[row('not_a_locale'),row('en-us',{other:'inert',author:{url:'inert'}},'./bad.json')];
  assert.deepEqual(run(t,manifest,{locales:rows}),{status:1,localesChecked:2,findings:[
    {code:'RESOURCE_LOCALE_UNSUPPORTED',localeIndex:0},
    {code:'DEFAULT_LOCALE_RESOURCE_REDUNDANT',localeIndex:1},
    {code:'RESOURCE_PATH_UNSUPPORTED',localeIndex:1},
    {code:'UNSUPPORTED_OVERRIDE_FIELD',localeIndex:1},
    {code:'INVALID_TRANSLATED_VALUE',field:'author',localeIndex:1}
  ]});
});
test('rejects unsupported manifest profiles, ambiguous JSON keys and oversized inputs',t=>{
  assert.deepEqual(run(t,{...manifest,manifest_version:'0.3'},{locales:[]}),{status:2,code:'UNSUPPORTED_MANIFEST_PROFILE'});
  assert.deepEqual(run(t,{...manifest,localization:{resources:'i18n/'+token+'/'+token+'.json'}},{locales:[]}),{status:2,code:'RESOURCE_TEMPLATE_UNSUPPORTED'});
  assert.deepEqual(run(t,manifest,'{"locales":[],"locale\\u0073":[]}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'locale-ledger'});
  assert.deepEqual(run(t,manifest,'x'.repeat(262145)),{status:2,code:'INVALID_INPUT'});
});
