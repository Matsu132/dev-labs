import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import {fileURLToPath} from 'node:url';
const run = name => spawnSync(process.execPath, [fileURLToPath(new URL('./fixture/'+name,import.meta.url))], {encoding:'utf8'});
test("json-import-attributes", async () => {
const ok=run('yes.mjs'); assert.equal(ok.status,0,ok.stderr); assert.equal(ok.stdout.trim(),'green');
const no=run('no.mjs'); assert.equal(no.status,1); assert.match(no.stderr,/ERR_IMPORT_ATTRIBUTE_MISSING/);
});
