import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {checkManifestEntry} from './case.mjs';
test("generated-cli-bin-entry",()=>{
 const manifest=JSON.parse(readFileSync(new URL('fixture/package.json',import.meta.url),'utf8'));
const expected='./built/entry.mjs';
const source=new URL('fixture/built/entry.mjs',import.meta.url);
assert.equal(checkManifestEntry(manifest,new Map()),'ENTRY_MISSING');
assert.equal(checkManifestEntry(manifest,new Map([[expected,'console.log(1);']])),'SHEBANG_MISSING');
assert.equal(checkManifestEntry(manifest,new Map([[expected,readFileSync(source,'utf8')]])),'READY');
const r=spawnSync(process.execPath,[fileURLToPath(source)],{encoding:'utf8'});
assert.equal(r.status,0,r.stderr);
assert.deepEqual(JSON.parse(r.stdout),{label:'green'});
});
