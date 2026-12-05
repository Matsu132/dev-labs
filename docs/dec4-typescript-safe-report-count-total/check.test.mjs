import assert from 'node:assert/strict';
import {test} from 'node:test';
import {total} from './case.mjs';
test("safe-report-count-total",async()=>{
 const max=Number.MAX_SAFE_INTEGER;
assert.deepEqual(total([2,3]),{state:'TOTAL',count:5});
assert.deepEqual(total([0,0]),{state:'TOTAL',count:0});
assert.deepEqual(total([max-1,1]),{state:'TOTAL',count:max});
assert.deepEqual(total([max,1]),{state:'TOTAL_OUT_OF_RANGE'});
assert.deepEqual(total([1,undefined]),{state:'MISSING_COUNT'});
assert.deepEqual(total([1,-1]),{state:'INVALID_COUNT'});
});

test('missing slots count as missing before overflow or invalid-count checks',()=>{
 assert.deepEqual(total([1,,3]),{state:'MISSING_COUNT'});
 assert.deepEqual(total(new Array(1)),{state:'MISSING_COUNT'});
 assert.deepEqual(total([-1,,3]),{state:'MISSING_COUNT'});
});
