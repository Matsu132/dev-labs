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
const f=cases=>({version:'2026-07-28',cases});
const row=(scope,capabilities,observations,coverageComplete=true)=>({scope,capabilities,observations,coverageComplete});
const listed=itemCount=>({outcome:'listed',itemCount});
const get=(code,index,methodIndex,level='note')=>({code,index,methodIndex,level});
test('a declared capability with a successful empty list is distinguishable from another success',()=>{
 assert.deepEqual(run(f([row(['tools/list','prompts/list','resources/list'],{tools:{},prompts:{},resources:{}},{
  'tools/list':listed(0),'prompts/list':listed(1),'resources/list':listed(2),
 })])),[0,{observations:[
  get('DECLARED_LIST_EMPTY_SUCCESS',0,0),get('DECLARED_LIST_SUCCESS',0,1),get('DECLARED_LIST_SUCCESS',0,2),
 ]}]);
});
test('explicitly unsupported is not the same as unobserved or a general error',()=>{
 assert.deepEqual(run(f([
  row(['tools/list','prompts/list','resources/list'],{tools:{},prompts:{},resources:{}},{
   'tools/list':{outcome:'unsupported'},'resources/list':{outcome:'other_error'},
  }),
 ])),[1,{observations:[get('DECLARED_LIST_UNSUPPORTED',0,0,'error'),get('DECLARED_LIST_UNOBSERVED',0,1),get('LIST_SUPPORT_INCONCLUSIVE',0,2)]}]);
});
test('incomplete coverage avoids concluding contradictions, success without declaration does not',()=>{
 assert.deepEqual(run(f([row(['tools/list'],{}, {'tools/list':listed(1)},false),row(['prompts/list'],{}, {'prompts/list':listed(0)})])),[1,{observations:[
  get('OBSERVATION_SCOPE_INCOMPLETE',0,0),get('LIST_SUCCESS_WITHOUT_DECLARATION',1,1,'error'),
 ]}]);
});
test('out-of-scope rows, payload fields and oversized fixtures fail fixed input validation',()=>{
 assert.deepEqual(run(f([row(['tools/list'],{}, {'prompts/list':listed(1)})])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f([row(['tools/list'],{}, {'tools/list':{...listed(1),items:['private-marker']}})])),[2,{code:'INVALID_INPUT'}]);
 assert.deepEqual(run(f(Array(257).fill(row(['tools/list'],{},{})))),[2,{code:'INVALID_INPUT'}]);
});
