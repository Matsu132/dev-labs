import assert from 'node:assert/strict';
import {test} from 'node:test';
import {labels} from './case.mjs';
test("stream-pipeline-errors",async()=>{
 const seen=[];
 await labels(['green','blue'],()=>true,value=>seen.push(value));
 assert.deepEqual(seen,['GREEN','BLUE']);
 await assert.rejects(labels(['green','omitted'],x=>x==='green',()=>{}), /Unrecognized fictional label/);
});
