import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const fixtures=JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const classify=x=>JSON.stringify([x.resource,x.scope,x.name]);
for (const [i,[input, expected]] of fixtures.entries()) test('synthetic case '+(i+1),()=>assert.deepEqual(classify(input),expected));
