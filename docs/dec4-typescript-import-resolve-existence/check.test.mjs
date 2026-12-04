import assert from 'node:assert/strict';
import {test} from 'node:test';
import {observe} from './fixture/check.mjs';
test('relative file URL resolution is not existence evidence',()=>{
 assert.deepEqual(observe(),[{protocol:'file:',exists:true},{protocol:'file:',exists:false}]);
});
