import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({initial,revision}){
 if(Object.keys(revision).some(key=>!Object.hasOwn(initial,key)))return null;
 return {...initial,...revision};
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
