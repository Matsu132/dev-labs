import assert from 'node:assert/strict';
import {test} from 'node:test';
import {project} from './case.mjs';
test("report-additive-fields",()=>{
 const base={version:1,count:0};
assert.deepEqual(project(base),{status:'ACCEPTED',count:0});
assert.deepEqual(project({...base,extra:{label:'synthetic'}}),project(base));
assert.deepEqual(project({version:1}),{status:'MISSING_COUNT'});
assert.deepEqual(project({version:1,count:'0'}),{status:'INVALID_COUNT'});
assert.deepEqual(project({...base,version:2}),{status:'UNSUPPORTED_VERSION'});
});
