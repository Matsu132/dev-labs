import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const fixtures=JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const classify=x=>x.number === undefined ? 'unrecorded' : x.number === 0 ? 'unspecified' : Number.isInteger(x.number) && x.number >= 1 && x.number <=24 ? ['trace','debug','info','warn','error','fatal'][Math.floor((x.number-1)/4)] : 'invalid';
for (const [i,[input, expected]] of fixtures.entries()) test('synthetic case '+(i+1),()=>assert.deepEqual(classify(input),expected));
