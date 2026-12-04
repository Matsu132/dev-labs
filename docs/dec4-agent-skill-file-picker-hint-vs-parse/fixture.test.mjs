import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({name,text}){
 const hint=name.endsWith('.json');let parsed;
 try{JSON.parse(text);parsed=true;}catch{parsed=false;}
 return {hint,parsed};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
