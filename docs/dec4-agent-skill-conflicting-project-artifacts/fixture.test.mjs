import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({sources}){
 const widths=[...new Set(sources.filter(x=>x.role==='current-policy').map(x=>x.width))];
 if(!widths.length)return {use:null,reason:'not-confirmed'};
 return widths.length===1?{use:widths[0]}:{use:null,reason:'conflict'};
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
