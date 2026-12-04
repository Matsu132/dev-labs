import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({filename}){
 const html=readFileSync(new URL('./'+filename,import.meta.url),'utf8');
 return {caption:html.includes('<caption>印刷前の確認</caption>'),column:html.includes('<th scope="col">結果</th>'),row:html.includes('<th scope="row">余白</th>')};
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
