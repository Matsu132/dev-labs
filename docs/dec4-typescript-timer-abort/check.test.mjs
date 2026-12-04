import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pause} from './case.mjs';
test("timer-abort",async()=>{
 assert.equal(await pause(1), 'ready');
const controller=new AbortController();
const pending=pause(1000,controller.signal);
controller.abort();
await assert.rejects(pending,{name:'AbortError',code:'ABORT_ERR'});
});
