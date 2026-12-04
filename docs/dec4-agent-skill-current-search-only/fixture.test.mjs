import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

async function run({finish}){
 const shown=[],pending=new Map();let current;
 const start=(id,value)=>{
  current=id;
  const {promise,resolve}=Promise.withResolvers();
  pending.set(id,{resolve,value});
  return promise.then(x=>{if(current===id)shown.push(x);});
 };
 const a=start('a','A'),b=start('b','B');
 for(const id of finish){const item=pending.get(id);item.resolve(item.value);await Promise.resolve();}
 await Promise.all([a,b]);
 return shown;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
