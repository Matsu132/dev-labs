import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({input}){if(!Array.isArray(input)||!input.every(x=>typeof x==='string'))return null;return JSON.parse(JSON.stringify(input));}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
