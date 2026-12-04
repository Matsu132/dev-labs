import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
const guide=readFileSync(new URL('./README.md',import.meta.url),'utf8');

function outcome({forward,reverse}){
  if(![0,1,2].includes(forward)||![0,1,2].includes(reverse)) return 'incomplete';
  if(forward===0&&reverse===0) return 'tie';
  const left=['tie','alpha','beta'][forward];
  const right=['tie','beta','alpha'][reverse];
  return left===right?left:'hold';
}

assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
for(const row of rows){
  test(row.id,()=>{
    assert.ok(guide.includes('| `'+row.id+'` |'),'the guide lists the fixture case');
    assert.equal(outcome(row),row.want);
  });
}
