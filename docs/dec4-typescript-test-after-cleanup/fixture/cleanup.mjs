import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
test('a disposable fixture',t=>{
 const name=join(process.cwd(),'known-fixture');
 mkdirSync(name);
 t.after(()=>rmSync(name,{recursive:true,force:true}));
 writeFileSync(join(name,'sample.txt'),'green');
 assert.equal(process.env.SIMULATE_FAILURE,'0','intentional example assertion');
});
