import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({events}){
 const ids=new Set(['c1','r1']);let selected=null;
 for(const [action,id] of events){
  if(action==='choose'&&ids.has(id))selected=id;
 }
 return selected;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
