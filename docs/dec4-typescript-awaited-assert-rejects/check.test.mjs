import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inspect} from './fixture/inspect.mjs';
test("awaited-assert-rejects",async()=>{
 assert.deepEqual(await inspect({label:'green'}),{accepted:true});
await assert.rejects(inspect({}), {code:'EXAMPLE_LABEL_MISSING'});
await assert.rejects(
 assert.rejects(inspect({}), {code:'OTHER_CODE'}),
 {code:'ERR_ASSERTION'}
);
});
