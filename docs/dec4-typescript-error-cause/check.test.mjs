import assert from 'node:assert/strict';
import { test } from 'node:test';
test("error-cause", async () => {
const {convert}=await import('./fixture/convert.mjs');
assert.equal(convert(()=> 'green'),'green');
const original=new TypeError('fictional parser detail');
assert.throws(()=>convert(()=>{ throw original; }), err => err.message==='Cannot read the synthetic label.' && err.cause===original);

});
