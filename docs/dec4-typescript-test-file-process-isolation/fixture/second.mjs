import {test} from 'node:test'; import assert from 'node:assert/strict';
import {palette} from './shared.mjs';
test('unchanged in second file',()=>{ assert.equal(palette.label,'green');console.log('ORIGINAL_OBSERVED'); });
