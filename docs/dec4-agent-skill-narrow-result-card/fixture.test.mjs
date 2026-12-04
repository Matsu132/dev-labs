import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const html=readFileSync(new URL('./card.html',import.meta.url),'utf8');
function run({width,columns,min,gap}){
 const cards=[...html.matchAll(/<article>(.*?)<\/article>/gu)];
 assert.equal(cards.length,2);
 for(const [,card] of cards) assert.ok(card.indexOf('<output>')>=0&&card.indexOf('<output>')<card.indexOf('<a '));
 return columns*min+(columns-1)*gap>width;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
