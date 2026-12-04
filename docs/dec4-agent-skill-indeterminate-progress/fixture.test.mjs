import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({total,count,complete}){
 if(complete)return '<p>検査完了</p>';
 if(total===undefined)return '<progress></progress>';
 return '<progress max="'+total+'" value="'+count+'"></progress>';
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
