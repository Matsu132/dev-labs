import assert from 'node:assert/strict';
import {test} from 'node:test';
import {decode} from './case.mjs';
test("streamed-utf8",()=>{
 const data=new TextEncoder().encode('青');
const chunks=Array.from(data,byte=>Uint8Array.of(byte));
assert.equal(decode(chunks),'青');
assert.notEqual(chunks.map(part=>new TextDecoder().decode(part)).join(''),'青');
assert.throws(()=>decode(chunks.slice(0,2)), TypeError);
});
