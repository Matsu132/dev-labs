import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function result(row){const {heading,time}=row.output;return {heading:heading==='受付',content:time==='09:00'};}

const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
assert.equal(new Set(cases.map(row=>row.id)).size,cases.length);
for(const row of cases) test(row.id,()=>assert.deepEqual(result(row),row.expect));
