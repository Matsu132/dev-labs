import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
test("test-reporter-destinations",()=>{
 const dir=mkdtempSync(join(tmpdir(),'report-destination-'));
try {
 const fixture=fileURLToPath(new URL('fixture/sample.mjs',import.meta.url));
 for (const [label,status] of [['green',0],['blue',1]]) {
  const tap=join(dir,label+'.tap');
  const r=spawnSync(process.execPath,['--test','--test-reporter=spec','--test-reporter-destination=stdout','--test-reporter=tap','--test-reporter-destination='+tap,fixture],{encoding:'utf8',env:{LABEL:label}});
  assert.equal(r.status,status,r.stderr);
  assert.match(r.stdout,/example label format/);
  assert.doesNotMatch(r.stdout,/^TAP version /m);
  assert.match(readFileSync(tap,'utf8'),new RegExp('^'+(status?'not ok':'ok')+' 1 - example label format','m'));
 }
} finally {rmSync(dir,{recursive:true,force:true});}
});
