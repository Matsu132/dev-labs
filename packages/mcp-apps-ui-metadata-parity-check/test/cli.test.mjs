import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const name='fiction-ui',uri='ui://sample.invalid/one',alternate='ui://sample.invalid/two';
const tool=(_meta,n=name)=>({name:n,_meta});
const catalog=(...tools)=>({tools});
const flat=()=>catalog(tool({'ui/resourceUri':uri}));
const nested=(visibility,resourceUri=uri)=>catalog(tool({ui:{resourceUri,visibility}}));
function run(t,b,a){
  const dir=mkdtempSync(join(tmpdir(),'mcp-apps-parity-cli-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const args=[b,a].map((x,i)=>{
    const path=join(dir,'fixture'+i);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for (const raw of [name,uri,alternate,dir]) assert.ok(!r.stdout.includes(raw));
  return {status:r.status,...JSON.parse(r.stdout)};
}
const matched=(state,beforeIndex=0,afterIndex=0)=>({state,beforeIndex,afterIndex});
test('flat-to-nested equivalent URI and explicit audience set are representation-only',t=>{
  assert.deepEqual(run(t,flat(),nested(['app','model'])),{status:0,outcomes:[matched('representation-only')],findings:[]});
  assert.deepEqual(run(t,flat(),nested()),{status:0,outcomes:[matched('representation-only')],findings:[]});
});
test('reports separately any changed URI or audience, including explicit empty list',t=>{
  assert.deepEqual(run(t,flat(),nested(['app'],alternate)),{status:1,outcomes:[matched('changed')],findings:[
    {code:'AUDIENCE_CHANGED',beforeIndex:0,afterIndex:0},{code:'RESOURCE_URI_CHANGED',beforeIndex:0,afterIndex:0}
  ]});
  assert.deepEqual(run(t,flat(),nested([])),{status:1,outcomes:[matched('changed')],findings:[{code:'AUDIENCE_CHANGED',beforeIndex:0,afterIndex:0}]});
});
test('equal sibling URI forms remain comparable but conflicting siblings never do',t=>{
  const both=catalog(tool({'ui/resourceUri':uri,ui:{resourceUri:uri}}));
  assert.deepEqual(run(t,flat(),both),{status:1,outcomes:[matched('unchanged')],findings:[{code:'DEPRECATED_RESOURCE_URI_REMAINS',afterIndex:0}]});
  const conflict=catalog(tool({'ui/resourceUri':uri,ui:{resourceUri:alternate}}));
  assert.deepEqual(run(t,conflict,nested()),{status:1,outcomes:[matched('unconfirmed')],findings:[{code:'CONFLICTING_RESOURCE_URI_KEYS',side:'before',index:0}]});
});
test('exact name matches ignore reordering, unrelated tools and do not pair duplicates',t=>{
  const unrelated={name:'plain-fixture'};
  assert.deepEqual(run(t,catalog(unrelated,...flat().tools),catalog(...nested().tools,unrelated)),{status:0,outcomes:[matched('representation-only',1,0)],findings:[]});
  assert.deepEqual(run(t,catalog(...flat().tools,...flat().tools),nested()),{status:1,outcomes:[matched('unconfirmed')],findings:[
    {code:'DUPLICATE_TOOL_NAME',side:'before',index:1,firstIndex:0}
  ]});
});
test('unsupported visibility and ambiguous or oversized input do not pass',t=>{
  assert.deepEqual(run(t,flat(),nested(['demo'])),{status:1,outcomes:[matched('unconfirmed')],findings:[{code:'INVALID_VISIBILITY',side:'after',index:0}]});
  assert.deepEqual(run(t,flat(),'{"tools":[],"tool\\u0073":[]}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'after'});
  assert.deepEqual(run(t,flat(),'x'.repeat(262145)),{status:2,code:'INVALID_INPUT'});
});
