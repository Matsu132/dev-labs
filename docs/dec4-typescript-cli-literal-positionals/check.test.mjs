import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseArgs} from 'node:util';
test("cli-literal-positionals",async()=>{
 const options={label:{type:'boolean'}};
const parse=args=>parseArgs({args,options,strict:true,allowPositionals:true});
const normal=parse(['--label']);
assert.equal(normal.values.label,true);
assert.deepEqual(normal.positionals,[]);
const literal=parse(['--','--label']);
assert.equal(literal.values.label,undefined);
assert.deepEqual(literal.positionals,['--label']);
});
