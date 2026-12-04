import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const segmenter=new Intl.Segmenter('ja',{granularity:'grapheme'});
function outcome(row){
 const original=row.input;
 const visible=[...segmenter.segment(original)].slice(0,2).map(x=>x.segment).join('');
 assert.equal(row.input,original);
 assert.notEqual(visible,original);
 if(row.id!=='ascii')assert.notEqual(original.slice(0,2),visible);
 return visible;
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
