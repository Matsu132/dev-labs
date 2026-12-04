import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({items,desired}){const n=items.filter(x=>x===desired).length;return !items.length?{status:'元の結果なし',reset:false}:!n?{status:'この条件では0件',reset:true}:{status:n+'件',reset:false};}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
