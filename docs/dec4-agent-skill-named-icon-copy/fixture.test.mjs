import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({html}){const matches=[...html.matchAll(/<button aria-label="([^"]+)">/gu)].map(x=>x[1]);return matches.length===2&&new Set(matches).size===2&&matches[0].includes('余白')&&matches[1].includes('折り返し');}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
