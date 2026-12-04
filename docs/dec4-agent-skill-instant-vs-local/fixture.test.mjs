import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const offset=/T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/u;
function run({a,b}){
 if(![a,b].every(x=>offset.test(x)&&Number.isFinite(Date.parse(x))))return 'unknown';
 return Date.parse(a)===Date.parse(b)?'same':'different';
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
