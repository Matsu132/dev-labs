import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const fixture=n=>fileURLToPath(new URL('../examples/'+n+'.json',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const catalog=()=>JSON.parse(readFileSync(fixture('catalog'),'utf8'));
const local=(t,calls,cat=catalog(),...flags)=>{
  const dir=mkdtempSync(join(tmpdir(),'tool-call-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const p=join(dir,'PRIVATE-CALLS'),c=join(dir,'PRIVATE-CATALOG');
  writeFileSync(p,typeof calls==='string'?calls:JSON.stringify(calls));
  writeFileSync(c,JSON.stringify(cat));
  return run(...flags,c,p);
};
function report(r,status){
  assert.equal(r.status,status,r.stderr);
  assert.equal(r.stderr,'');
  assert.doesNotMatch(r.stdout,/PRIVATE|SYNTHETIC-MARKER/);
  return JSON.parse(r.stdout).findings;
}
const codes=(r,s)=>report(r,s).map(x=>x.code);
test('checks actual valid and invalid fixture files',()=>{
  assert.deepEqual(report(run(fixture('catalog'),fixture('valid')),0),[]);
  assert.deepEqual(codes(run(fixture('catalog'),fixture('invalid')),1),[
    'UNKNOWN_TOOL','ARGUMENT_TYPE','ARGUMENT_ENUM','UNKNOWN_ARGUMENT_FORBIDDEN','REQUIRED_ARGUMENT','UNKNOWN_ARGUMENT_ALLOWED',
  ]);
});
test('warnings alone pass and only requested portable identifiers are shown',t=>{
  const calls=[{name:'open',arguments:{extra:'SYNTHETIC-MARKER','PRIVATE unsafe':'SYNTHETIC-MARKER'}}];
  const findings=report(local(t,calls,catalog(),'--show-identifiers'),0);
  assert.equal(findings[0].argument,'extra');
  assert.equal(findings[0].tool,'open');
  assert.equal(findings[1].argument,undefined);
  assert.equal(findings[0].severity,'warning');
  assert.equal(report(local(t,calls),0)[0].tool,undefined);
});
test('rejects unsupported schemas without issuing a partial verdict about a call',t=>{
  const cat=catalog();
  cat.tools[0].inputSchema.properties.count.minimum=2;
  cat.tools[1].inputSchema.additionalProperties={type:'string'};
  assert.deepEqual(codes(local(t,[{name:'sample',arguments:{}},{name:'open',arguments:{}}],cat),1),
    ['UNSUPPORTED_SCHEMA','UNSUPPORTED_SCHEMA']);
});
test('checks null, array, union object children, finite numbers and exact enum primitive types',t=>{
  const cat={tools:[{name:'types',inputSchema:{type:'object',properties:{
    obj:{type:['object','null'],properties:{child:{type:'number'}}},
    flag:{type:'boolean'},list:{type:'array'},nil:{type:'null'},choice:{enum:[1,true,null]},
  }}}]};
  const valid=[{name:'types',arguments:{obj:{child:1.5},flag:false,list:[],nil:null,choice:true}}];
  assert.deepEqual(report(local(t,valid,cat),0),[]);
  valid[0].arguments={obj:{child:'1'},flag:0,list:{},nil:false,choice:'1'};
  assert.deepEqual(codes(local(t,valid,cat),1),['ARGUMENT_TYPE','ARGUMENT_TYPE','ARGUMENT_TYPE','ARGUMENT_TYPE','ARGUMENT_ENUM']);
});
test('handles duplicate catalog names, malformed calls and bounded input',t=>{
  const cat=catalog();
  cat.tools.push(cat.tools[0]);
  assert.deepEqual(codes(local(t,[],cat),1),['DUPLICATE_TOOL']);
  assert.deepEqual(codes(local(t,[{name:'sample',arguments:[]}]),1),['CALL_SHAPE']);
  const malformed=local(t,'PRIVATE-NOT-JSON');
  assert.equal(malformed.status,2);
  assert.equal(malformed.stderr,'{"code":"INPUT_JSON"}\n');
  const oversized=local(t,' '.repeat(262145));
  assert.equal(oversized.status,2);
  assert.equal(oversized.stderr,'{"code":"INPUT_LIMIT"}\n');
});
