import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({expectedGroups,records}){
 const groups=expectedGroups.map(group=>{
   const matches=records.filter(row=>row.group===group);
   return [group,matches.filter(row=>row.pass).length,matches.length];
 });
 const ratios=groups.filter(([, ,n])=>n).map(([,p,n])=>p/n);
 return {
   groups,
   all:records.length?records.filter(row=>row.pass).length/records.length:null,
   equalGroup:ratios.length?ratios.reduce((a,b)=>a+b,0)/ratios.length:null,
 };
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
