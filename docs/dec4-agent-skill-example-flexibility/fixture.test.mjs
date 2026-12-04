import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function result(row){return row.heading==='お手入れ'&&row.steps.some(x=>x.includes('乾いた布で拭')||x.includes('乾拭き'));}

const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
assert.equal(new Set(cases.map(row=>row.id)).size,cases.length);
for(const row of cases) test(row.id,()=>assert.deepEqual(result(row),row.expect));
