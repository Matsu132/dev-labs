import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function result(row){
 const plan={'check-margins':['margins.md'],'check-wrapping':['wrapping.md'],'read-title':[]};
 assert.ok(Object.hasOwn(plan,row.task));
 for(const name of plan[row.task]){
   assert.ok(readFileSync(new URL('./'+name,import.meta.url),'utf8').trim());
 }
 return {read:plan[row.task]};
}

const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
assert.equal(new Set(cases.map(row=>row.id)).size,cases.length);
for(const row of cases) test(row.id,()=>assert.deepEqual(result(row),row.expect));
