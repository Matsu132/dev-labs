import assert from 'node:assert/strict';
import {test} from 'node:test';
import {classify} from './case.mjs';
test("child-report-state",()=>{
 const ok={signal:null,spawnError:false,status:1,stdout:'{"state":"fail"}'};
assert.equal(classify(ok),'CHECK_FAILED');
assert.equal(classify({...ok,spawnError:true,status:null}),'START_NOT_CONFIRMED');
assert.equal(classify({...ok,signal:'SIGTERM',status:null}),'TERMINATED');
assert.equal(classify({...ok,status:0,stdout:''}),'NO_REPORT');
assert.equal(classify({...ok,stdout:'notes'}),'BAD_REPORT');
});
