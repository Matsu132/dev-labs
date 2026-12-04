import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({name,format,file}){const size=file===undefined?'容量未確認':readFileSync(new URL('./'+file,import.meta.url)).length+' B';return name+'（'+format+'、'+size+'）';}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
