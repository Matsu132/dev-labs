import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
const guide=readFileSync(new URL('./README.md',import.meta.url),'utf8');

const capacity={compact:4,regular:6};
function outcome({required,requested}){
  if(requested) return capacity[requested]>=required?'use:'+requested:'ask';
  return capacity.regular>=required?'default:regular':'ask';
}

assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
for(const row of rows){
  test(row.id,()=>{
    assert.ok(guide.includes('| `'+row.id+'` |'),'the guide lists the fixture case');
    assert.equal(outcome(row),row.want);
  });
}
