import assert from 'node:assert/strict';
import test from 'node:test';
import {explainPinChange,matchesPin,pinTool} from '../dist/index.js';

const original={
 name:'sensitive-original-tool',
 description:'sensitive-description',
 inputSchema:{properties:{sensitiveField:{enum:['sensitive-first','sensitive-second']}},type:'object'},
 outputSchema:{type:'object'},
 annotations:{readOnlyHint:true},
 title:'sensitive-title',
};
const pin=pinTool('sensitive-server',original);

test('canonical equivalence still matches',()=>{
 const reordered={...original,inputSchema:{type:'object',properties:original.inputSchema.properties}};
 assert.deepEqual(explainPinChange(pin,original,reordered),{status:'match'});
 assert.ok(matchesPin(pin,pin.server,reordered));
});

test('each changed field maps to its fixed category, including additions/removals',()=>{
 for(const [key,value,category] of [
  ['name','sensitive-new-tool','tool_identity'],
  ['description','sensitive-new-description','description'],
  ['inputSchema',{type:'string'},'input_schema'],
  ['outputSchema',null,'output_schema'],
  ['annotations',{},'annotations'],
  ['sensitiveExtra','sensitive-metadata','other'],
 ]){
  assert.deepEqual(explainPinChange(pin,original,{...original,[key]:value}),{status:'changed',categories:[category]});
 }
 const {description:ignored,...removed}=original;
 assert.deepEqual(explainPinChange(pin,original,removed),{status:'changed',categories:['description']});
});

test('array order matters and multi-category output is deterministic and redacted',()=>{
 const candidate={...original,title:'sensitive-new-title',description:'sensitive-new-description',
  inputSchema:{...original.inputSchema,properties:{sensitiveField:{enum:['sensitive-second','sensitive-first']}}}};
 const report=explainPinChange(pin,original,candidate);
 assert.deepEqual(report,{status:'changed',categories:['description','input_schema','other']});
 assert.doesNotMatch(JSON.stringify(report),/sensitive|digest|sensitiveField/);
});

test('wrong and invalid baselines are rejected before inspecting a candidate',()=>{
 const uninspected=new Proxy({name:'sensitive-candidate'},{get(){throw new Error('unexpected candidate access');}});
 const tampered={...pin,digest:'sensitive-wrong-digest'};
 assert.deepEqual(explainPinChange(tampered,original,uninspected),{status:'baseline_mismatch'});
 assert.deepEqual(explainPinChange(pin,null,uninspected),{status:'baseline_mismatch'});
 assert.deepEqual(explainPinChange(pin,{...original,title:'sensitive-changed-title'},uninspected),{status:'baseline_mismatch'});
});

test('invalid candidate has no details',()=>{
 assert.deepEqual(explainPinChange(pin,original,{name:''}),{status:'invalid_candidate'});
 assert.deepEqual(explainPinChange(pin,original,{...original,sensitiveNumber:Infinity}),{status:'invalid_candidate'});
});
