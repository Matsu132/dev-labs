import {test} from 'node:test';
test('stable appearance', t=>t.assert.snapshot(process.env.EXAMPLE_LABEL));
