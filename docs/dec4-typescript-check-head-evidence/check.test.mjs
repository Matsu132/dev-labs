import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compareHead} from './case.mjs';
test("check-head-evidence",()=>{
 const requested='a'.repeat(40);
assert.equal(compareHead(requested,{head_sha:requested,conclusion:'success'}),'EXACT_HEAD');
assert.equal(compareHead(requested,{head_sha:'b'.repeat(40),conclusion:'success'}),'DIFFERENT_HEAD');
assert.equal(compareHead(requested,{conclusion:'success'}),'HEAD_UNRECORDED');
assert.equal(compareHead(requested,{head_sha:requested,conclusion:'failure'}),'EXACT_HEAD');
});
