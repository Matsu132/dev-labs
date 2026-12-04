import assert from 'node:assert/strict';
import {test} from 'node:test';
import {collect} from './case.mjs';
test("partial-report-import",async()=>{
 let release;
const first=new Promise(resolve=>{release=resolve;});
const second=Promise.reject(new Error('fictional missing report'));
const third=Promise.resolve({count:3});
const snapshot=collect([first,second,third]);
release({count:1});
assert.deepEqual(await snapshot,[{index:0,status:'available',count:1},{index:1,status:'unavailable'},{index:2,status:'available',count:3}]);
});
