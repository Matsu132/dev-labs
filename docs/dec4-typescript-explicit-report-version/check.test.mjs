import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inspect} from './case.mjs';
test("explicit-report-version",async()=>{
 assert.equal(inspect({version:1,ok:true}),'PASS');
assert.equal(inspect({version:2,verdict:'fail'}),'FAIL');
assert.equal(inspect({version:1,verdict:'pass'}),'INVALID_V1');
assert.equal(inspect({version:2,ok:true}),'INVALID_V2');
assert.equal(inspect({ok:true}),'VERSION_MISSING');
assert.equal(inspect({version:3,ok:true}),'VERSION_UNSUPPORTED');
});
