import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const file=path=>fileURLToPath(new URL('../'+path,import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[file('dist/cli.mjs'),...args],{encoding:'utf8'});
const data=result=>JSON.parse(result.stdout).findings;
async function pair(t,catalog,wrappers){
  const dir=await mkdtemp(join(tmpdir(),'wrapper-parity-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const a=join(dir,'private-catalog.json');
  const b=join(dir,'private-wrappers.json');
  await writeFile(a,Buffer.isBuffer(catalog)?catalog:JSON.stringify(catalog));
  await writeFile(b,Buffer.isBuffer(wrappers)?wrappers:JSON.stringify(wrappers));
  return run(a,b);
}

test('example pair is in sync through built CLI',()=>{
  const result=run(file('examples/catalog.json'),file('examples/in-sync.json'));
  assert.equal(result.status,0);
  assert.deepEqual(data(result),[]);
});

test('all five drift codes are distinct and redact parameter text',()=>{
  const result=run(file('examples/catalog.json'),file('examples/drift.json'));
  assert.equal(result.status,1);
  assert.equal(result.stderr,'');
  assert.deepEqual(data(result),[
    {code:'WRAPPER_MISSING_REQUIRED',tool:'list_books'},
    {code:'WRAPPER_ADDS_REQUIRED',tool:'list_books'},
    {code:'DUPLICATE_WRAPPER',tool:'list_books'},
    {code:'UNKNOWN_FORWARDED_TOOL',tool:'archive_book'},
    {code:'MISSING_WRAPPER',tool:'count_pages'},
  ]);
  assert.doesNotMatch(result.stdout,/shelf|index|description|\.json/u);
});

test('required properties are case-sensitive sets and order is irrelevant',async t=>{
  const r=await pair(t,{tools:[{name:'one',inputSchema:{required:['two','Three']}}]},
    {wrappers:[{tool:'one',required:['Three','two']}]});
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
  const q=await pair(t,{tools:[{name:'one',inputSchema:{required:['three']}}]},
    {wrappers:[{tool:'one',required:['Three']}]});
  assert.equal(q.status,1);
  assert.deepEqual(data(q).map(x=>x.code),['WRAPPER_MISSING_REQUIRED','WRAPPER_ADDS_REQUIRED']);
});

test('invalid catalog, paginated or ambiguous catalog and oversized fixtures fail closed',async t=>{
  for(const catalog of [{tools:[],nextCursor:'private cursor'},{tools:[{name:'one',inputSchema:{}},{name:'one',inputSchema:{}}]},Buffer.alloc(512*1024+1,32)]){
    const r=await pair(t,catalog,{wrappers:[]});
    assert.equal(r.status,2);
    assert.deepEqual(data(r),[{code:'INVALID_CATALOG'}]);
  }
});

test('invalid wrappers and usage produce only a stable code',async t=>{
  const r=await pair(t,{tools:[]},{wrappers:[{tool:'one',required:['duplicate','duplicate']}]});
  assert.equal(r.status,2);
  assert.deepEqual(data(r),[{code:'INVALID_WRAPPER_LIST'}]);
  assert.deepEqual(data(run()),[{code:'INVALID_ARGUMENTS'}]);
});
