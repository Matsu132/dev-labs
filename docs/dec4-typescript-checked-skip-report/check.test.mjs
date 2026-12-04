import assert from 'node:assert/strict';
import {test} from 'node:test';
import {classify} from './case.mjs';
test("checked-skip-report",()=>{
 const report=coverage=>({findings:[],coverage});
assert.equal(classify(report('checked')),'CHECKED_CLEAN');
assert.equal(classify(report('not-applicable')),'NOT_APPLICABLE');
assert.equal(classify(report('not-supported')),'NOT_SUPPORTED');
assert.equal(classify(report(undefined)),'UNKNOWN');
assert.equal(classify({coverage:'not-supported',findings:[{}]}),'UNKNOWN');
});
