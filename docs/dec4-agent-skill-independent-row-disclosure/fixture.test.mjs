import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({ops}){
 const rows={row1:{controls:'panel1',expanded:false},row2:{controls:'panel2',expanded:false}};
 for(const row of ops)rows[row].expanded=!rows[row].expanded;
 return rows;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
