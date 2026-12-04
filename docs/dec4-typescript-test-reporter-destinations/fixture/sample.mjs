import assert from 'node:assert/strict';
import {test} from 'node:test';
test('example label format',()=>assert.equal(process.env.LABEL,'green'));
