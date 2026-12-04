import {test} from 'node:test'; import assert from 'node:assert/strict';
import {palette} from './shared.mjs';
test('mutating case',()=>{ assert.equal(palette.label,'green');palette.label='blue';assert.equal(palette.label,'blue');console.log('MUTATION_OBSERVED'); });
