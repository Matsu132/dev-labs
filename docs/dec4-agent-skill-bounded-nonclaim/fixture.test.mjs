import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function result(row){
  const statuses=row.checks.map(c=>!c.needed?'not-applicable':!Object.hasOwn(c,'value')?'unverified':c.value===12?'pass':'fail');
  const passed=statuses.filter(x=>x==='pass').length;
  const assessed=statuses.filter(x=>x==='pass'||x==='fail').length;
  return {statuses,passed,assessed,rate:assessed?passed/assessed:null};
}

const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
assert.equal(new Set(cases.map(row=>row.id)).size,cases.length);
for(const row of cases) test(row.id,()=>assert.deepEqual(result(row),row.expect));
