import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({html}){assert.ok(html.includes('run-42-A'));return html.match(/<bdi dir="ltr">([^<]+)<\/bdi>/u)?.[1]??null;}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
