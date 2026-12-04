import assert from 'node:assert/strict';
import {test} from 'node:test';
import {promisify} from 'node:util';
import {read,store} from './case.mjs';
test("bound-promisify",async()=>{
 assert.equal(await read(),'green');
const unbound=promisify(store.get);
await assert.rejects(unbound(),TypeError);
});
