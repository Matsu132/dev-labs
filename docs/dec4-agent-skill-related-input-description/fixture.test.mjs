import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({html}){assert.match(html,/<label for="result">結果JSON<\/label>/u);const id=html.match(/aria-describedby="([^"]+)"/u)[1];return [...html.matchAll(/<p id="([^"]+)">([^<]+)<\/p>/gu)].find(x=>x[1]===id)?.[2]??null;}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
