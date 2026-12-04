import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const schema=JSON.parse(readFileSync(new URL('./schema.json',import.meta.url),'utf8'));
function outcome({value}){
 const branch=schema.allOf.find(x=>x.if.properties.status.const===value.status);
 if(!branch)return false;
 if(!branch.then.required.every(key=>Object.hasOwn(value,key)))return false;
 return schema.properties.status.enum.includes(value.status)
  &&(!Object.hasOwn(value,'count')||(Number.isInteger(value.count)&&value.count>=schema.properties.count.minimum))
  &&(!Object.hasOwn(value,'reason')||(typeof value.reason==='string'&&value.reason.length>=schema.properties.reason.minLength));
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
