import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({events}){
 let composing=false,last;const values=[];
 for(const [event,value] of events){
   if(event==='compositionstart'){composing=true;continue;}
   if(event==='compositionend')composing=false;
   if(composing||value===last)continue;
   values.push(value);last=value;
 }
 return values;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
