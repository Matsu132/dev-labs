import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createHash} from 'node:crypto';
function outcome(row){
 const hash=text=>createHash('sha256').update(text,'utf8').digest('hex');
 assert.equal(hash('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 if(!Object.hasOwn(row,'recorded'))return 'unverified';
 return hash(row.recorded)===hash(row.found)?'match':'mismatch';
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
