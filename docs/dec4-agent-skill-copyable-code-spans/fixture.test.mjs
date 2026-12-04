import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const guide=readFileSync(new URL('./README.md',import.meta.url),'utf8');
function run({display}){
 assert.ok(guide.includes('- '+display+'\n'));
 const open=display.match(/^`+/u)[0], close=display.match(/`+$/u)[0];
 assert.equal(close,open);
 const inside=display.slice(open.length,-close.length);
 for(const run of inside.matchAll(/`+/gu))assert.ok(run[0].length<open.length);
 return inside;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
