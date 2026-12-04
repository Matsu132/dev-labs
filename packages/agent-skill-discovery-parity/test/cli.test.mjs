import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=(...paths)=>spawnSync(process.execPath,[file('src/cli.mjs'),...paths],{encoding:'utf8'});
const data=r=>JSON.parse(r.stdout);
const row=(key,name,description)=>({key,name,description});
async function fixture(t,a,b){
  const dir=await mkdtemp(join(tmpdir(),'skill-discovery-parity-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const first=join(dir,'private-authored.json'),second=join(dir,'private-catalog.json');
  await writeFile(first,Buffer.isBuffer(a)?a:JSON.stringify({skills:a}));
  await writeFile(second,Buffer.isBuffer(b)?b:JSON.stringify({skills:b}));
  return run(first,second);
}

test('matches identical metadata by key even if listing order differs',()=>{
  const r=run(file('examples/authored.json'),file('examples/catalog.json'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{paired:2,findings:[]});
});
test('reports name, description and missing rows in both directions without values',async t=>{
  const r=await fixture(t,[
    row('private-a','shape-count','Count blue shapes.'),
    row('private-b','missing-plain','Synthetic entry.'),
    row('private-c','another-skill','Synthetic entry.'),
  ],[
    row('private-c','another-skill','Synthetic entry.'),
    row('private-a','count-shapes','Count ALL blue shapes.'),
    row('private-d','outdated-extra','Previously documented.'),
  ]);
  assert.equal(r.status,1);
  assert.equal(r.stderr,'');
  assert.deepEqual(data(r),{paired:2,findings:[
    {code:'NAME_MISMATCH',authored:0,catalog:1},
    {code:'DESCRIPTION_MISMATCH',authored:0,catalog:1},
    {code:'MISSING_CATALOG_ROW',authored:1,catalog:null},
    {code:'MISSING_AUTHORED_ROW',authored:null,catalog:2},
  ]});
  assert.doesNotMatch(r.stdout,/private|shape|previously|\.json/iu);
});
test('same name with independent keys is not a metadata collision finding',async t=>{
  const rows=[row('one','example-skill','First description.'),row('two','example-skill','Second description.')];
  const r=await fixture(t,rows,rows);
  assert.equal(r.status,0);
  assert.deepEqual(data(r),{paired:2,findings:[]});
});
test('duplicate keys, malformed rows and read bounds fail without partial report',async t=>{
  const text=row('safe','skill-one','Synthetic');
  for(const wrong of [[text,text],[{...text,description:'   '}],[{...text,description:'猫'.repeat(1025)}],Buffer.alloc(512*1024+1,32)]){
    const r=await fixture(t,[text],wrong);
    assert.equal(r.status,2);
    assert.equal(r.stderr,'');
    assert.deepEqual(data(r),{paired:null,findings:[{code:'INVALID_SNAPSHOT',side:'catalog'}]});
  }
});
