import assert from 'node:assert/strict';
import {test} from 'node:test';
import {format,status} from './case.mjs';
test("diagnostic-channel",async()=>{
 const seen=[];
const callback=record=>seen.push(record);
status.subscribe(callback);
try { assert.equal(format('green'),'GREEN'); } finally { status.unsubscribe(callback); }
assert.equal(format('blue'),'BLUE');
assert.deepEqual(seen,[{phase:'formatted'}]);
});
