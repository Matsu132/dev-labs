import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({value,unit}){
 if(unit!=='mm'&&unit!=='cm')return null;
 const m=value.match(/^(\d{1,3})(?:[.](\d{1,3}))?$/u);
 if(!m)return null;
 const um=(Number(m[1])*1000+Number((m[2]??'').padEnd(3,'0')))*(unit==='cm'?10:1);
 return {pass:um<=12000,shown:(Math.round(um/100)/10).toFixed(1)+' mm'};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
