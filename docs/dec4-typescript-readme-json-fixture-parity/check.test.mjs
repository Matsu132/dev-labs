import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {compare} from './case.mjs';
test("readme-json-fixture-parity",()=>{
 const get=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const markdown=get('README.md');
const fixture=JSON.parse(get('fixture/sample.json'));
assert.equal(compare(markdown,fixture),'MATCH');
assert.equal(compare(markdown.replace('"EXAMPLE"', '"CHANGED"'),fixture),'DIFFERENT');
assert.equal(compare(markdown.replace('"EXAMPLE"', 'invalid'),fixture),'INVALID_JSON');
assert.equal(compare(markdown.replace('sample-report','missing'),fixture),'MARKER_UNCONFIRMED');
});
