import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const labels={ja:'用紙サイズ',en:'Paper size'};
function outcome({locale}){
 return Object.hasOwn(labels,locale)?{label:labels[locale],id:'label-demo',flag:'--paper-size'}:{unsupported:locale,supported:Object.keys(labels)};
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
