import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const sets={A:['shared','old'],B:['shared','new']};
function run({from,to}){return {from,to,added:sets[to].filter(x=>!sets[from].includes(x)),removed:sets[from].filter(x=>!sets[to].includes(x))};}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
