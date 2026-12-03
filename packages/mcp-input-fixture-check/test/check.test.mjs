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
 const dir=mkdtempSync(join(tmpdir(),'input-fixture-check-'));
 try{
  const path=join(dir,'synthetic-input.json');
  writeFileSync(path,raw?data:JSON.stringify(data));
  return run(path);
 }finally{rmSync(dir,{force:true,recursive:true});}
}
const schema=(properties,required=[])=>({type:'object',properties,required});
const text={type:'string'};
const round=(requestId,answers={confirmation:'example-repo'})=>({
 requestId,schema:schema({confirmation:text},['confirmation']),retry:{requestId,answers},
});

test('legitimate confirmation text and exactly chained rounds pass',()=>{
 assert.deepEqual(run(example('confirmation')),{exit:0,findings:[]});
 assert.deepEqual(supplied({rounds:[round('first'),{...round('second'),previousRequestId:'first'}]}),
  {exit:0,findings:[]});
});

test('flags each prohibited credential category without field names, labels or answer values',()=>{
 assert.deepEqual(run(example('prohibited-fields')),{exit:1,findings:[
  {code:'REQUESTS_PASSWORD',round:0,field:0},{code:'REQUESTS_API_KEY',round:0,field:1},
  {code:'REQUESTS_TOKEN',round:0,field:2},{code:'REQUESTS_PAYMENT_CREDENTIAL',round:0,field:3},
 ]});
});

test('distinguishes unrequested, missing and wrongly typed answers',()=>{
 const request=round('review',{notes:'synthetic note',approved:'no'});
 request.schema=schema({confirmation:text,approved:{type:'boolean'}},['confirmation','approved']);
 assert.deepEqual(supplied({rounds:[request]}),{exit:1,findings:[
  {code:'UNEXPECTED_ANSWER',round:0,answer:0},
  {code:'MISSING_REQUIRED_ANSWER',round:0,field:0},
  {code:'ANSWER_TYPE_MISMATCH',round:0,field:1},
 ]});
});

test('requires exact retry IDs and previous links and rejects repeated request IDs',()=>{
 const second={...round('Second'),previousRequestId:'First',retry:{requestId:'second',answers:{confirmation:'yes'}}};
 assert.deepEqual(supplied({rounds:[round('first'),second,round('first')]}),{exit:1,findings:[
  {code:'PREVIOUS_REQUEST_MISMATCH',round:1},{code:'RETRY_REQUEST_MISMATCH',round:1},
  {code:'DUPLICATE_REQUEST_ID',round:2},{code:'PREVIOUS_REQUEST_MISMATCH',round:2},
 ]});
});

test('checks the supported scalar types without coercion',()=>{
 const request=round('scalars',{integer:0,number:0.5,boolean:false,text:''});
 request.schema=schema({integer:{type:'integer'},number:{type:'number'},boolean:{type:'boolean'},text},
  ['integer','number','boolean','text']);
 assert.deepEqual(supplied({rounds:[request]}),{exit:0,findings:[]});
 request.retry.answers.integer=0.5;
 assert.deepEqual(supplied({rounds:[request]}),{exit:1,findings:[{code:'ANSWER_TYPE_MISMATCH',round:0,field:0}]});
});

test('rejects unsupported schema, inconsistent requirements, malformed and oversized fixtures',()=>{
 const unknown=round('shape');
 unknown.schema=schema({nested:{type:'object'}});
 assert.deepEqual(supplied({rounds:[unknown]}),{exit:2,findings:[{code:'INVALID_ROUND',round:0}]});
 unknown.schema=schema({confirmation:text},['notDeclared']);
 assert.deepEqual(supplied({rounds:[unknown]}),{exit:2,findings:[{code:'INVALID_ROUND',round:0}]});
 const invalid={exit:2,findings:[{code:'INVALID_FIXTURE'}]};
 assert.deepEqual(supplied(' ',true),invalid);
 assert.deepEqual(supplied(' '.repeat(128*1024+1),true),invalid);
 assert.deepEqual(supplied({rounds:Array.from({length:17},(_,i)=>round(String(i)))}),invalid);
 assert.deepEqual(run(),{exit:2,findings:[{code:'INVALID_ARGUMENTS'}]});
});
