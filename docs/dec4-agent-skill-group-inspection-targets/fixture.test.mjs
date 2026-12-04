import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({html}){return html.includes('<fieldset><legend>検査対象</legend>')&&[...html.matchAll(/type="radio" name="target"/gu)].length===2;}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
