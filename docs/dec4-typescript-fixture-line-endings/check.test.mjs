import assert from 'node:assert/strict';
import {test} from 'node:test';
import {lines} from './fixture/read.mjs';
test("fixture-line-endings",async()=>{
 for(const text of ['green\n\nblue\n','green\r\n\r\nblue\r\n','green\n\nblue']) {
 assert.deepEqual(await lines(text),['green','','blue']);
}
});
