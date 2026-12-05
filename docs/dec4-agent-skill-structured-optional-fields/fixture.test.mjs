import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({report}){
 if(!Object.hasOwn(report,'wastedSheets'))return 'omitted';
 const n=report.wastedSheets;
 if(n===null)return 'unknown';
 return Number.isSafeInteger(n)&&n>=0?'measured:'+n:'invalid';
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
