import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import process from 'node:process';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {matchesPin, pinTool} from '../dist/index.js';

const vectors = JSON.parse(readFileSync(new URL('./fixtures/pin-compatibility.json',import.meta.url),'utf8'));
const cli = fileURLToPath(new URL('../dist/cli.js',import.meta.url));

for (const {label,pin,approved,equivalent,changed} of vectors) {
 test('library keeps the frozen digest: '+label, () => {
  const reloadedPin = JSON.parse(JSON.stringify(pin));
  const reloaded = JSON.parse(approved);
  assert.deepEqual(pinTool(pin.server,reloaded),pin);
  assert.deepEqual(pinTool(pin.server,JSON.parse(equivalent)),pin);
  assert.equal(matchesPin(reloadedPin,pin.server,JSON.parse(JSON.stringify(reloaded))),true);
  assert.equal(matchesPin(reloadedPin,pin.server,JSON.parse(changed)),false);
 });

 test('compiled verification CLI reads the frozen vector: '+label, t => {
  const dir = mkdtempSync(join(tmpdir(),'tool-pin-compatibility-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const pinPath = join(dir,'approved-pin.json');
  const candidatePath = join(dir,'candidate.json');
  const pinJson = JSON.stringify(pin);
  writeFileSync(pinPath,pinJson,'utf8');
  for (const [candidate,code,status] of [[approved,0,'match'],[equivalent,0,'match'],[changed,1,'changed']]) {
   writeFileSync(candidatePath,candidate,'utf8');
   const result = spawnSync(process.execPath,[cli,'--server',pin.server,pinPath,candidatePath],{
    encoding:'utf8',timeout:5000,
   });
   assert.equal(result.error,undefined);
   assert.equal(result.status,code,result.stderr);
   assert.equal(result.stdout,JSON.stringify({status})+'\n');
   assert.equal(result.stderr,'');
   assert.equal(readFileSync(candidatePath,'utf8'),candidate);
   assert.equal(readFileSync(pinPath,'utf8'),pinJson);
  }
 });
}
