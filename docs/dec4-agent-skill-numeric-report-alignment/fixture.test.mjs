import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({rows}){
 const original=JSON.stringify(rows);
 const view=rows.map(([label,value])=>[label,value===null?'未確認':value+'件',value===null?'left':'right']);
 assert.equal(JSON.stringify(rows),original);
 return view;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
