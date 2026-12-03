import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const example=name=>fileURLToPath(new URL('../examples/'+name+'.json',import.meta.url));
function run(...args){
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
 assert.ifError(result.error);
 assert.equal(result.signal,null);
 assert.equal(result.stderr,'');
 return {exit:result.status,...JSON.parse(result.stdout)};
}
function supplied(data,raw=false){
 const dir=mkdtempSync(join(tmpdir(),'upload-metadata-check-'));
 try{
  const path=join(dir,'synthetic-metadata.json');
  writeFileSync(path,raw?data:JSON.stringify(data));
  return run(path);
 }finally{rmSync(dir,{force:true,recursive:true});}
}

const policy=(allowedMimeTypes=['application/pdf'],maxFileBytes=8,maxTotalBytes=12)=>
 ({allowedMimeTypes,maxFileBytes,maxTotalBytes});
const file=(name='example.pdf',sizeBytes=4,mimeType='application/pdf')=>({name,sizeBytes,mimeType});

test('allows exact budgets and does not require the named files to exist',()=>{
 assert.deepEqual(run(example('boundary')),{exit:0,findings:[]});
});

test('reports stable redacted codes for each named metadata defect',()=>{
 assert.deepEqual(run(example('mismatch')),{exit:1,findings:[
  {code:'FILE_BUDGET_EXCEEDED',index:1},
  {code:'DUPLICATE_NAME_SIZE_CONFLICT',index:1,firstIndex:0},
  {code:'EXTENSION_MIME_MISMATCH',index:2},
  {code:'MIME_NOT_ALLOWED',index:3},
  {code:'MISSING_SIZE',index:3},
  {code:'INVALID_SIZE',index:4},
  {code:'TOTAL_BUDGET_EXCEEDED',count:3},
 ]});
});

test('uses final extension and MIME essence case-insensitively but treats names exactly',()=>{
 assert.deepEqual(supplied({policy:policy(['IMAGE/JPEG']),uploads:[
  file('Example.v1.JPG',2,'image/jpeg'),file('example.v1.JPG',4,'IMAGE/JPEG'),
 ]}),{exit:0,findings:[]});
 assert.deepEqual(supplied({policy:policy(['application/example']),uploads:[file('sample.bin',2,'application/example')]}),
  {exit:0,findings:[]});
 assert.deepEqual(supplied({policy:policy(['application/example']),uploads:[file('sample.pdf',2,'application/example')]}),
  {exit:1,findings:[{code:'EXTENSION_MIME_MISMATCH',index:0}]});
});

test('counts every valid declared size exactly, even above the safe integer aggregate',()=>{
 const max=Number.MAX_SAFE_INTEGER;
 assert.deepEqual(supplied({policy:policy(undefined,max,max),uploads:[file('same.pdf',max),file('same.pdf',max)]}),
  {exit:1,findings:[{code:'TOTAL_BUDGET_EXCEEDED',count:2}]});
 assert.deepEqual(supplied({policy:policy([],0,0),uploads:[]}),{exit:0,findings:[]});
});

test('distinguishes invalid MIME and negative, non-integer or absent sizes',()=>{
 const uploads=[file('first.pdf',-1),file('second.pdf','2'),file('third.pdf',0,'not-a-mime'),file('fourth.pdf',1,'application/pdf\n')];
 assert.deepEqual(supplied({policy:policy(),uploads}),{exit:1,findings:[
  {code:'INVALID_SIZE',index:0},{code:'INVALID_SIZE',index:1},{code:'INVALID_MIME_TYPE',index:2},{code:'INVALID_MIME_TYPE',index:3},
 ]});
});

test('rejects malformed policy, unsupported upload row shape and fixture limits',()=>{
 assert.deepEqual(supplied({policy:policy(['application/pdf','APPLICATION/PDF']),uploads:[]}),
  {exit:2,findings:[{code:'INVALID_POLICY'}]});
 assert.deepEqual(supplied({policy:policy(),uploads:[file('a/b.pdf')]}),
  {exit:2,findings:[{code:'INVALID_UPLOAD',index:0}]});
 const invalid={exit:2,findings:[{code:'INVALID_FIXTURE'}]};
 assert.deepEqual(supplied({policy:policy(),uploads:Array.from({length:129},()=>file())}),invalid);
 assert.deepEqual(supplied(' '.repeat(128*1024+1),true),invalid);
 assert.deepEqual(supplied('{',true),invalid);
 assert.deepEqual(run(),{exit:2,findings:[{code:'INVALID_ARGUMENTS'}]});
});
