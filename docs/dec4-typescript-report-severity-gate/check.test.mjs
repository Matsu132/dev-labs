import assert from 'node:assert/strict';
import {test} from 'node:test';
import {view} from './case.mjs';
test("report-severity-gate",async()=>{
 const advisory=view('warning','advisory');
const strict=view('warning','strict');
assert.equal(advisory.level,strict.level);
assert.equal(advisory.gate,'continue');
assert.equal(strict.gate,'stop');
assert.deepEqual(view('surprise','strict'),{gate:'unknown'});
});
