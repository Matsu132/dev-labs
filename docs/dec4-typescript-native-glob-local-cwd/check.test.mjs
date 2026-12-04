import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {cases} from './case.mjs';
test("native-glob-local-cwd",()=>{
 const d=mkdtempSync(join(tmpdir(),'known-cases-'));
try {
 mkdirSync(join(d,'cases','more'),{recursive:true});
 for (const path of ['cases/z.json','cases/more/a.json','cases/note.txt','outside.json'])
   writeFileSync(join(d,path),'{}');
 assert.deepEqual(cases(d),['cases/more/a.json','cases/z.json']);
 assert.throws(()=>cases('relative'),TypeError);
} finally { rmSync(d,{recursive:true,force:true}); }
});
