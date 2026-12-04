import assert from 'node:assert/strict';
import {test} from 'node:test';
import {classify} from './case.mjs';
test("jsonl-report-completion",()=>{
 const parse=text=>text.trimEnd().split('\n').map(line=>JSON.parse(line));
const f='{"kind":"finding"}';
const c='{"kind":"complete","count":1}';
assert.equal(classify(parse(f+'\n'+c)),'COMPLETE');
assert.equal(classify(parse(f)),'INCOMPLETE');
assert.equal(classify(parse('{"kind":"complete","count":1}')),'COUNT_MISMATCH');
assert.equal(classify(parse(f+'\n'+c+'\n'+f)),'ROW_AFTER_COMPLETION');
});
