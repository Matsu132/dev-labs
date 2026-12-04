import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const nav=(name)=>({name,links:[['前','#page1'],['現在','#page2'],['次','#page3']],current:2});
function run({names}){
 const [a,b]=names.map(nav);assert.deepEqual(a.links,b.links);assert.equal(a.current,b.current);
 return a.name===b.name;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
