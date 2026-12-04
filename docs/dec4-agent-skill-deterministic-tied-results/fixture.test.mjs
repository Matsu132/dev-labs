import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({rows,preserve}){
 const result=preserve?rows:rows.toSorted(([a,scoreA],[b,scoreB])=>scoreB-scoreA||(a<b?-1:a>b?1:0));
 return result.map(([id])=>id);
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
