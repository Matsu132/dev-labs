import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({record}){
 let data;
 try { data=JSON.parse(record); } catch { return 'unreadable'; }
 if(!data||typeof data.id!=='string') return 'unreadable';
 if(data.id!=='a') return 'wrong-target';
 if(!Number.isSafeInteger(data.pages)||data.pages<0) return 'unreadable';
 return data.pages===1?'pass':'fail';
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
