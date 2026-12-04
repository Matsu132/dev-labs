import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const {expected,cases}=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
function match(actual,expected,mode){
 if(actual?.name!==expected.name)return false;
 const found=actual.children??[],wanted=expected.children??[];
 const descendantMode=mode==='deep-equal'?mode:'contain';
 if(mode!=='contain')return found.length===wanted.length&&wanted.every((child,i)=>match(found[i],child,descendantMode));
 let cursor=0;
 return wanted.every((child)=>{
   while(cursor<found.length){
     if(match(found[cursor++],child,descendantMode))return true;
   }
   return false;
 });
}
for(const row of cases)test(row.id,()=>assert.deepEqual(['contain','equal','deep-equal'].map(mode=>match(row.tree,expected,mode)),row.want));
