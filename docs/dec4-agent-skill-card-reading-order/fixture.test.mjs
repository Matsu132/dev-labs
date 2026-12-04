import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({file}){
 const html=readFileSync(new URL('./'+file,import.meta.url),'utf8');
 const text=[...html.matchAll(/<li id="([^"]+)">/gu)].map(m=>m[1]);
 const explicit=new Map([...html.matchAll(/#([a-z]+)\{order:(\d+)\}/gu)].map(m=>[m[1],Number(m[2])]));
 const visual=text.toSorted((a,b)=>(explicit.get(a)??0)-(explicit.get(b)??0));
 assert.deepEqual(text,['choose','check','review']);
 return visual.every((id,i)=>id===text[i]);
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
