import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({runs}){
 const known=runs.filter(x=>Object.hasOwn(x,'knownUnits'));
 const unknown=runs.length-known.length;
 const knownSubtotal=known.length?known.reduce((n,x)=>n+x.knownUnits,0):null;
 return {ms:runs.reduce((n,x)=>n+x.ms,0),knownSubtotal,unknown,total:unknown?null:knownSubtotal};
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
