import assert from 'node:assert/strict';
import {test} from 'node:test';
import {interpret} from './case.mjs';
test("exit-verdict-consistency",()=>{
 assert.equal(interpret(0,'pass'),'PASS');
assert.equal(interpret(1,'fail'),'FAIL');
assert.equal(interpret(0,'fail'),'CONTRACT_MISMATCH');
assert.equal(interpret(1,'pass'),'CONTRACT_MISMATCH');
assert.equal(interpret(2,'pass'),'UNKNOWN_EXIT');
assert.equal(interpret(0,'unknown'),'UNKNOWN_VERDICT');
});
