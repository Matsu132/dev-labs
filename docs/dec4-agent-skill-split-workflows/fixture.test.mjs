import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
const guide=readFileSync(new URL('./README.md',import.meta.url),'utf8');

function outcome({output}){
  if(output==='preview-page') return 'preview';
  if(output==='release-note') return 'change-note';
  throw Error('clarify the outcome');
}

assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
for(const row of rows){
  test(row.id,()=>{
    assert.ok(guide.includes('| `'+row.id+'` |'),'the guide lists the fixture case');
    assert.equal(outcome(row),row.want);
  });
}
