import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({opener,openerPresent,close}){
 assert.ok(['escape','button'].includes(close));
 return openerPresent?opener:'heading';
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
