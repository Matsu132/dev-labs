import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fits} from './case.mjs';
test("fixture-budget-utf8",()=>{
 assert.equal('ABC'.length,'青緑赤'.length);
assert.equal(fits('ABC',3),true);
assert.equal(fits('青緑赤',3),false);
assert.equal(fits('青A',4),true);
assert.equal(fits('青AB',4),false);
});
