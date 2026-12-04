import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({html}){
 assert.match(html,/<button disabled>適用<\/button>/u);
 assert.doesNotMatch(html,/<form/u);
 return /<input [^>]*readonly[^>]*value="demo-12"|<output[^>]*>demo-12<\/output>/u.test(html);
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,async()=>assert.deepEqual(await run(row),row.want));
