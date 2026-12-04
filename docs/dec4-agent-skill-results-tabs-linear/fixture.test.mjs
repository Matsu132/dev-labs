import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const pages=JSON.parse(readFileSync(new URL('./pages.json',import.meta.url),'utf8'));
function run({view}){
 const ids=view==='tab'?pages.tabs.map(x=>x.target):pages.linear;
 return ids.map(id=>{const page=pages.sections.find(x=>x.id===id);return [page.heading,page.state];});
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
