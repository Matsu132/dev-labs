import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({html}){return [...html.matchAll(/aria-current="page"/gu)].length===1&&html.includes('<span aria-current="page">結果の見方</span></nav>');}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
