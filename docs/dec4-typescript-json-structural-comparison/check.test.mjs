import assert from 'node:assert/strict';
import {test} from 'node:test';

test("json-structural-comparison",async()=>{
 const a=JSON.parse('{"name":"sample","rows":[1,2]}');
const reordered=JSON.parse('{"rows":[1,2],"name":"sample"}');
assert.notEqual(JSON.stringify(a),JSON.stringify(reordered));
assert.deepStrictEqual(a,reordered);
assert.notDeepStrictEqual(a,{name:'sample',rows:[2,1]});
assert.notDeepStrictEqual(a,{rows:[1,2]});
});
