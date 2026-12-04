import {test} from 'node:test';
test('palette', async t => {
 await t.test('green', ()=>console.log('GREEN_CASE_RAN'));
 await t.test('blue', ()=>console.log('BLUE_CASE_RAN'));
});
