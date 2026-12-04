import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function result(row){
  const required={title:'Demo',width:12},draft={...row.draft},edits=[];
  while(edits.length<row.budget){
    const bad=Object.keys(required).find(key=>required[key]!==draft[key]);
    if(bad===undefined) break;
    draft[bad]=required[bad];edits.push(bad);
  }
  return {status:Object.keys(required).every(key=>required[key]===draft[key])?'pass':'hold',edits,draft};
}

const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
assert.equal(new Set(cases.map(row=>row.id)).size,cases.length);
for(const row of cases) test(row.id,()=>assert.deepEqual(result(row),row.expect));
