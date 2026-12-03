import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
const run=(...args:string[])=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});

test('warning-only results fail only with the opt-in flag',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  writeFileSync(file,JSON.stringify({content:[],structuredContent:{ok:true}}));
  const normal=run('-',file);
  const strict=run('--fail-on-warning','-',file);
  assert.equal(normal.status,0,normal.stderr);
  assert.equal(strict.status,1,strict.stderr);
  assert.deepEqual(JSON.parse(strict.stdout),JSON.parse(normal.stdout));
  assert.deepEqual(JSON.parse(strict.stdout),{findings:[{severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'}]});
  writeFileSync(file,JSON.stringify({content:[{type:'text',text:'{"ok":true}'}],structuredContent:{ok:true}}));
  assert.equal(run('--fail-on-warning','-',file).status,0);
  writeFileSync(file,'{');
  const invalid=run('--fail-on-warning','-',file);
  assert.equal(invalid.status,2);
  assert.equal(invalid.stdout,'');
});

test('validation errors still fail with or without the option',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  writeFileSync(file,'{}');
  assert.equal(run('-',file).status,1);
  assert.equal(run('--fail-on-warning','-',file).status,1);
});
