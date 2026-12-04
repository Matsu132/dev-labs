import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Buffer} from 'node:buffer';
test("buffer-view-copy",()=>{
 const source=Buffer.from([11,22,33]);
const view=source.subarray(0,2);
const legacyView=source.slice(0,2);
const saved=Buffer.from(view);
source[0]=44;
assert.deepEqual([...view],[44,22]);
assert.deepEqual([...legacyView],[44,22]);
assert.deepEqual([...saved],[11,22]);
});
