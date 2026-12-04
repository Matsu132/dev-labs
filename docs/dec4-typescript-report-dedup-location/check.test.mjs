import assert from 'node:assert/strict';
import {test} from 'node:test';
import {prioritize} from './case.mjs';
test("report-dedup-location",()=>{
 const first={scope:'first',code:'EXAMPLE',position:1};
assert.deepEqual(prioritize([first,{...first},{...first,position:2},{...first,scope:'second'},{...first,position:undefined}]),{unique:3,duplicate:1,ambiguous:1});
});
