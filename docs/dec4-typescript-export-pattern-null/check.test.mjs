import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,cpSync,existsSync,rmSync} from 'node:fs';
test("export-pattern-null",()=>{
 const temp=mkdtempSync(join(tmpdir(),'exports-example-'));
try {
 const local=join(temp,'node_modules/sample-colors');
 mkdirSync(join(temp,'node_modules'));
 cpSync(fileURLToPath(new URL('fixture/package',import.meta.url)),local,{recursive:true});
 assert.equal(existsSync(join(local,'src/colors/private/lilac.mjs')),true);
 const entry=join(temp,'consumer.mjs');
 cpSync(fileURLToPath(new URL('fixture/consumer.mjs',import.meta.url)),entry);
 const r=spawnSync(process.execPath,[entry],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
 assert.deepEqual(r.stdout.trim().split('\n'),['green','ERR_PACKAGE_PATH_NOT_EXPORTED']);
} finally {rmSync(temp,{recursive:true,force:true});}
});
