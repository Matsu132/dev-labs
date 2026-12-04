import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({ids,numeric}){
 const record=JSON.parse(JSON.stringify({ids:numeric?ids.map(Number):ids,count:ids.length}));
 if(!numeric)assert.deepEqual(record.ids,ids);
 return {count:record.count,type:typeof record.count,distinct:new Set(record.ids).size};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
