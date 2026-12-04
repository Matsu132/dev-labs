import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const prerequisites={margin:[],title:[],confirm:['margin','title'],handoff:['confirm']};
function outcome({events}){
 const done=new Set();
 for(const event of events){
   const missing=prerequisites[event].find(key=>!done.has(key));
   if(missing)return event+' blocked: '+missing;
   done.add(event);
 }
 return done.has('handoff')?'pass':'incomplete';
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
