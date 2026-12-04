import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const chart=JSON.parse(readFileSync(new URL('./chart.json',import.meta.url),'utf8'));
function run({alt}){return Boolean(alt.goal&&alt.trend&&alt.unit===chart.unit&&JSON.stringify(alt.values)===JSON.stringify(chart.values));}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
