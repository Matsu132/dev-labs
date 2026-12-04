import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({total,size,page}){
 if(!Number.isInteger(page)||page<1||page>Math.ceil(total/size))return null;
 const end=Math.min(page*size,total);return {start:(page-1)*size+1,end,total,next:end<total};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
