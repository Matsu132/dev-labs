import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const html=readFileSync(new URL('./controls.html',import.meta.url),'utf8');
function run({label}){return [...html.matchAll(/<(a|button)\b[^>]*>([^<]+)<\/\1>/gu)].find(x=>x[2]===label)?.[1];}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
