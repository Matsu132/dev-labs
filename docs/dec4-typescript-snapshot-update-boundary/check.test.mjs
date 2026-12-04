import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,copyFileSync,readFileSync,rmSync} from 'node:fs';
test("snapshot-update-boundary",async()=>{
 const cwd=mkdtempSync(join(tmpdir(),'example-snapshot-'));
try {
 const sample=join(cwd,'sample.mjs');
 copyFileSync(fileURLToPath(new URL('fixture/sample.mjs',import.meta.url)),sample);
 const snapshot=join(cwd,'sample.mjs.snapshot');
 const run=(label,update)=>spawnSync(process.execPath,['--test',...(update?['--test-update-snapshots']:[]),sample],{cwd,env:{EXAMPLE_LABEL:label},encoding:'utf8'});
 const first=run('green',true);
 assert.equal(first.status,0,first.stderr||first.stdout);
 const before=readFileSync(snapshot,'utf8');
 assert.equal(run('green',false).status,0);
 assert.equal(run('blue',false).status,1);
 assert.equal(readFileSync(snapshot,'utf8'),before);
 assert.equal(run('blue',true).status,0);
 assert.notEqual(readFileSync(snapshot,'utf8'),before);
 assert.equal(run('blue',false).status,0);
} finally { rmSync(cwd,{recursive:true,force:true}); }
});
