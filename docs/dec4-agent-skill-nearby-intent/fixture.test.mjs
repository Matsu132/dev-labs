import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome(row){
 assert.match(row.prompt,/棚ラベル/u);
 if(row.artifact===null)return 'clarify';
 return row.artifact==='print-preview'?'in':'out';
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
