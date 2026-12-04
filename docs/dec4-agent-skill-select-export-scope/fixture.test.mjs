import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const items=Array.from({length:12},(_,i)=>({id:i+1,include:i<7}));
function run({scope}){
 const filtered=items.filter(x=>x.include);
 if(scope==='page')return ['現在ページ',filtered.slice(0,3).length];
 if(scope==='filtered')return ['絞り込み後',filtered.length];
 if(scope==='all')return ['全件',items.length];
 return null;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
