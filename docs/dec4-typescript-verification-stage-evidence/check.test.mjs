import assert from 'node:assert/strict';
import {test} from 'node:test';
import {coverage} from './case.mjs';
test("verification-stage-evidence",()=>{
 const head='a'.repeat(40);
const base=[{stage:'typecheck',head_sha:head,conclusion:'success'},{stage:'build',head_sha:'b'.repeat(40),conclusion:'success'}];
assert.deepEqual(coverage(head,base),[{stage:'build',status:'NO_EXACT_HEAD'},{stage:'typecheck',status:'PASSED'},{stage:'cli-test',status:'UNRECORDED'}]);
const cli={stage:'cli-test',head_sha:head,conclusion:'failure'};
assert.deepEqual(coverage(head,[...base,cli]).at(-1),{stage:'cli-test',status:'FAILED'});
assert.deepEqual(coverage(head,[...base,cli,cli]).at(-1),{stage:'cli-test',status:'AMBIGUOUS'});
});
