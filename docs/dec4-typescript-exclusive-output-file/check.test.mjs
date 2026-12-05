import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writeNew} from './case.mjs';
test("exclusive-output-file",()=>{
 const dir=mkdtempSync(join(tmpdir(),'saved-label-'));
try {
 const path=join(dir,'label.txt');
 writeNew(path,'green');
 assert.throws(()=>writeNew(path,'blue'), {code:'EEXIST'});
 assert.equal(readFileSync(path,'utf8'),'green');
} finally { rmSync(dir,{recursive:true,force:true}); }
});
