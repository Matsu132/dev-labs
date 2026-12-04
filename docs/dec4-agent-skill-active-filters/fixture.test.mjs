import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const records=[{kind:'catalog',state:'pass'},{kind:'catalog',state:'fail'},{kind:'result',state:'pass'}];
function run({remove}){
 const source={kind:'catalog',state:'pass'};
 const active=Object.entries(source).filter(([key])=>remove!=='all'&&key!==remove);
 return {labels:active.map(([a,b])=>a+':'+b),count:records.filter(row=>active.every(([a,b])=>row[a]===b)).length};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
