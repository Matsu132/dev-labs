import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({text,max}){
 if(text.length<=max)return [text];
 const parts=text.split(' ');
 return parts.length===2&&parts.every(p=>p.length<=max)?parts:null;
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
