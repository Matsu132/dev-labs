import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkBehavior} from '../src/index.js';
const f=(annotations:object,before:object,after:object,afterRepeat?:object)=>checkBehavior({annotations,before,after,...(afterRepeat===undefined?{}:{afterRepeat})});
test('read only unchanged',()=>assert.deepEqual(f({readOnlyHint:true},{a:1},{a:1}),[]));
test('read only mutation',()=>assert.equal(f({readOnlyHint:true},{a:1},{a:2})[0].code,'READ_ONLY_MUTATION'));
test('read only repeat mutation',()=>assert.equal(f({readOnlyHint:true},{},{},{a:1})[0].code,'READ_ONLY_MUTATION'));
test('additive write',()=>assert.deepEqual(f({readOnlyHint:false,destructiveHint:false},{a:1},{a:1,b:2}),[]));
test('replacement and removal',()=>{for(const after of [{a:2},{}])assert.equal(f({readOnlyHint:false,destructiveHint:false},{a:1},after)[0].code,'NON_ADDITIVE_CHANGE');});
test('repeat removal',()=>assert.equal(f({readOnlyHint:false,destructiveHint:false},{},{a:1},{})[0].code,'NON_ADDITIVE_CHANGE'));
test('idempotent repeat',()=>assert.deepEqual(f({readOnlyHint:false,idempotentHint:true},{},{a:1},{a:1}),[]));
test('non idempotent repeat',()=>assert.equal(f({readOnlyHint:false,idempotentHint:true},{},{a:1},{a:2})[0].code,'NON_IDEMPOTENT_CHANGE'));
test('missing repeat',()=>assert.equal(f({readOnlyHint:false,idempotentHint:true},{},{})[0].code,'REPEAT_NOT_OBSERVED'));
test('missing read hint',()=>assert.equal(f({},{},{})[0].code,'READ_ONLY_UNSPECIFIED'));
test('invalid fixture',()=>{assert.equal(checkBehavior(null)[0].code,'INVALID_FIXTURE');assert.equal(f({readOnlyHint:'true'},{},{})[0].code,'INVALID_FIXTURE');});

test('non-record objects cannot pass off as JSON fixture records',()=>{
  const valid={annotations:{readOnlyHint:true},before:{},after:{},afterRepeat:{}};
  const invalid=[new Map(),new Date(0),new (class Snapshot { a=1; })(),[]];
  for (const value of invalid) {
    for (const key of ['annotations','before','after','afterRepeat']) {
      assert.deepEqual(checkBehavior({...valid,[key]:value}),[{severity:'error',code:'INVALID_FIXTURE'}]);
    }
  }
  assert.deepEqual(checkBehavior(new Map()),[{severity:'error',code:'INVALID_FIXTURE'}]);
});
test('ordinary JSON objects and prototype-free records remain valid',()=>{
  const snapshot:Record<string,unknown>=Object.assign(Object.create(null) as Record<string,unknown>,{a:1});
  assert.deepEqual(f({readOnlyHint:true},snapshot,snapshot),[]);
  assert.deepEqual(checkBehavior(JSON.parse('{"annotations":{"readOnlyHint":true},"before":{"a":1},"after":{"a":1}}')),[]);
});
