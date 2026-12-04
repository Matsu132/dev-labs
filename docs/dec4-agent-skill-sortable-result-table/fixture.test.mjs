import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const rows=[{id:'b',count:7},{id:'a',count:2}];
function run({column,direction}){
 const sign=direction==='ascending'?1:-1;
 const sorted=rows.toSorted((a,b)=>sign*(a[column]<b[column]?-1:a[column]>b[column]?1:0));
 assert.ok(sorted.every(entry=>rows.some(x=>x.id===entry.id&&x.count===entry.count)));
 return {headers:{[column]:direction},ids:sorted.map(x=>x.id)};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
