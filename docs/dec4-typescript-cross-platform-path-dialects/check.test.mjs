import assert from 'node:assert/strict';
import {test} from 'node:test';
import {basename} from './case.mjs';
test("cross-platform-path-dialects",async()=>{
 assert.equal(basename({dialect:'windows',text:String.raw`C:\folder\green.txt`}), 'green.txt');
assert.equal(basename({dialect:'posix',text:'/folder/blue.txt'}), 'blue.txt');
assert.equal(basename({dialect:'posix',text:String.raw`/folder/back\slash.txt`}),String.raw`back\slash.txt`);
assert.throws(()=>basename({dialect:'unknown',text:'green.txt'}),TypeError);
});
