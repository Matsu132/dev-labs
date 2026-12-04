import assert from 'node:assert/strict';
import {test} from 'node:test';
import {label} from './case.mjs';
test("report-coordinate-units",async()=>{
 assert.deepEqual(label({kind:'record-index',index:0}),{kind:'record-index',index:0});
const text='😀a';
const offset=text.indexOf('a');
assert.equal(offset,2);
assert.deepEqual(label({kind:'utf16-source',line:0,character:offset}),{kind:'source-display',line:1,column:3,columnUnit:'UTF-16'});
assert.throws(()=>label({kind:'byte-offset',index:0}),TypeError);
});
