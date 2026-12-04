import assert from 'node:assert/strict';
import {test} from 'node:test';
import {preview} from './case.mjs';
test("report-display-counts",()=>{
 const rows=Object.freeze(['A','B','C']);
assert.deepEqual(preview(rows,2,3),{status:'TOTAL_RECORDED',displayed:['A','B'],displayedCount:2,total:3,omitted:1});
assert.deepEqual(preview(rows,2),{status:'TOTAL_UNCONFIRMED',displayed:['A','B'],displayedCount:2});
assert.deepEqual(preview(rows,2,1),{status:'INVALID_TOTAL'});
assert.deepEqual(rows,['A','B','C']);
});
