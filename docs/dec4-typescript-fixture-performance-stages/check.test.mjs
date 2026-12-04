import assert from 'node:assert/strict';
import {test} from 'node:test';
import {measure,names} from './fixture/measure.mjs';
import {performance} from 'node:perf_hooks';
test("fixture-performance-stages",()=>{
 const r=measure('["green",99,"blue"]');
assert.equal(r.count,2);
assert.deepEqual(r.stages.map(x=>x.name),names);
assert.ok(r.stages.every(x=>Number.isFinite(x.duration)&&x.duration>=0));
assert.ok(names.every(name=>performance.getEntriesByName(name,'measure').length===0));
});
