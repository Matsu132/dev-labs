import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({requested,available}){
 const value=requested.toLowerCase(), base=value.split('-')[0];
 return available.includes(value)?value:available.includes(base)?base:null;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
