import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
test("literal-file-url",()=>{
 const d=mkdtempSync(join(tmpdir(),'literal-file-url-'));
try {
 const path=join(d,'sample label #1.txt');
 writeFileSync(path,'green');
 const url=pathToFileURL(path);
 assert.equal(url.hash,'');
 assert.match(url.href,/sample%20label%20%231\.txt$/);
 assert.equal(fileURLToPath(url),path);
 assert.equal(readFileSync(url,'utf8'),'green');
} finally { rmSync(d,{recursive:true,force:true}); }
});
