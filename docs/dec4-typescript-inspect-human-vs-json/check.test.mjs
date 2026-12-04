import assert from 'node:assert/strict';
import {test} from 'node:test';
import {human,machine} from './fixture/present.mjs';
test("inspect-human-vs-json",()=>{
 const a={start:true,label:'green'};
const b={label:'green',start:true};
assert.equal(human(a),human(b));
assert.ok(human(a).indexOf('label:')<human(a).indexOf('start:'));
assert.deepEqual(JSON.parse(machine(a)),a);
assert.deepEqual(JSON.parse(machine(b)),b);
});
