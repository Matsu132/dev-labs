import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
function run(rows){
 const dir=mkdtempSync(join(tmpdir(),'mcp-progress-'));
 try{
  const path=join(dir,'in.json');
  writeFileSync(path,JSON.stringify(rows));
  const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),path],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  return [r.status,JSON.parse(r.stdout)];
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const f=properties=>({schemas:[{properties}]});
test('missing defaults are ignored and null, false and zero stay distinct',()=>{
 assert.deepEqual(run(f({x:{type:'boolean'},a:{type:'null',enum:[null],default:null},b:{type:'boolean',enum:[false],default:false},c:{type:'integer',enum:[0],default:0}})),[0,{observations:[]}]);
});
test('type and enum mismatches are independent non-failing notes',()=>{
 assert.deepEqual(run(f({a:{type:'boolean',enum:[false],default:0},b:{type:'integer',enum:[0.5],default:0.5}})),[0,{observations:[
  {code:'DEFAULT_TYPE_MISMATCH',schemaIndex:0,propertyIndex:0,level:'note'},
  {code:'DEFAULT_ENUM_MISMATCH',schemaIndex:0,propertyIndex:0,level:'note'},
  {code:'DEFAULT_TYPE_MISMATCH',schemaIndex:0,propertyIndex:1,level:'note'},
 ]}]);
});
test('structural equality ignores object key order but not array order',()=>{
 assert.deepEqual(run(f({a:{type:'object',enum:[{x:0,y:false}],default:{y:false,x:0}},b:{type:'array',enum:[[1,0]],default:[0,1]}})),[0,{observations:[
  {code:'DEFAULT_ENUM_MISMATCH',schemaIndex:0,propertyIndex:1,level:'note'},
 ]}]);
});
test('composition and refs are inert and invalid direct declaration is distinct',()=>{
 assert.deepEqual(run(f({a:{$ref:'#/$defs/sample',default:'inert'},b:{type:['null','boolean'],default:null},c:{enum:[],default:0}})),[1,{observations:[
  {code:'DEFAULT_CONSTRAINTS_OUTSIDE_PROFILE',schemaIndex:0,propertyIndex:0,level:'note'},
  {code:'DEFAULT_CONSTRAINTS_OUTSIDE_PROFILE',schemaIndex:0,propertyIndex:1,level:'note'},
  {code:'INVALID_ENUM_DECLARATION',schemaIndex:0,propertyIndex:2,level:'error'},
 ]}]);
 assert.deepEqual(run(f(Object.fromEntries(Array.from({length:257},(_,i)=>['p'+i,{}])))),[2,{code:'INVALID_INPUT'}]);
});
