import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const fixture=name=>fileURLToPath(new URL('../examples/'+name,import.meta.url));

function expectResult(args,exit,findings){
  const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify({findings})+'\n');
}
function withFixture(value,testFile){
  const directory=mkdtempSync(join(tmpdir(),'result-budget-'));
  try{
    const path=join(directory,'private-result.json');
    writeFileSync(path,typeof value==='string'?value:JSON.stringify(value));
    testFile(path);
  }finally{rmSync(directory,{recursive:true,force:true});}
}

test('explicit exact and one-byte-over UTF-8 boundary fixtures',()=>{
  expectResult([fixture('exact-budget.json')],0,[]);
  expectResult([fixture('one-byte-over.json')],1,[
    {code:'RESULT_OVER_BUDGET',result:0,bytes:48,limit:47},
    {code:'BLOCK_OVER_BUDGET',result:0,block:0,bytes:34,limit:33},
  ]);
});

test('attributes base64 sizing to the right block without decoding or reporting its data',()=>{
  withFixture({policy:{maxResultBytes:1000,maxBlockBytes:500,maxBase64BytesByMime:{'image/png':3}},
    results:[{content:[]},{content:[{type:'text',text:'local sample'},
      {type:'image',mimeType:'IMAGE/PNG',data:'AQ=='},
      {type:'audio',mimeType:'audio/wav',data:'Ag=='},
      {type:'resource',resource:{blob:'AAEC',mimeType:'image/png',uri:'example://synthetic.invalid/report'}},
    ]}]},path=>expectResult([path],1,[
    {code:'BASE64_OVER_BUDGET',result:1,block:1,bytes:4,decodedBytes:1,limit:3},
    {code:'BASE64_OVER_BUDGET',result:1,block:3,bytes:4,decodedBytes:3,limit:3},
  ]));
});

test('low-density warnings are deterministic character counts and nonfatal',()=>{
  withFixture({policy:{maxResultBytes:1000,maxBlockBytes:500},results:[{content:[
    {type:'text',text:' '.repeat(80)},
    {type:'text',text:'試'.repeat(64)},
    {type:'text',text:'x'.repeat(63)},
    {type:'text',text:'abcd'.repeat(40)},
  ]}]},path=>expectResult([path],0,[
    {code:'LOW_DENSITY_TEXT',result:0,block:0,characters:80,whitespaceCharacters:80,maxSameCharacters:80,maxShortRepeatMatches:79},
    {code:'LOW_DENSITY_TEXT',result:0,block:1,characters:64,whitespaceCharacters:0,maxSameCharacters:64,maxShortRepeatMatches:63},
    {code:'LOW_DENSITY_TEXT',result:0,block:3,characters:160,whitespaceCharacters:0,maxSameCharacters:40,maxShortRepeatMatches:156},
  ]));
});

test('structured content contributes to the serialized result budget',()=>{
  const result={content:[],structuredContent:{label:'retained only locally'}};
  const bytes=Buffer.byteLength(JSON.stringify(result),'utf8');
  withFixture({policy:{maxResultBytes:bytes-1,maxBlockBytes:500},results:[result]},
    path=>expectResult([path],1,[{code:'RESULT_OVER_BUDGET',result:0,bytes,limit:bytes-1}]));
});

test('invalid input wins over earlier findings; reports no values or file paths',()=>{
  const invalid=[{code:'INVALID_FIXTURE'}];
  withFixture({results:[{content:[]}]},path=>expectResult([path],2,invalid));
  withFixture({policy:{maxResultBytes:1,maxBlockBytes:1},results:[
    {content:[{type:'text',text:'local text'}]},
    {content:[{type:'image',mimeType:'image/png',data:'not canonical'}]},
  ]},path=>expectResult([path],2,invalid));
  withFixture(' '.repeat(8*1024*1024+1),path=>expectResult([path],2,invalid));
  const nested={};
  let tip=nested;
  for(let i=0;i<33;i++)tip=tip.next={};
  withFixture({policy:{maxResultBytes:1000,maxBlockBytes:500},results:[{content:[],structuredContent:nested}]},
    path=>expectResult([path],2,invalid));
  expectResult([],2,invalid);
});
