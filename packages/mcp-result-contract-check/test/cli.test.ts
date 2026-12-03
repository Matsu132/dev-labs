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

test('expected outcomes distinguish success and well-formed tool errors',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  const mismatch={findings:[{severity:'error',code:'UNEXPECTED_OUTCOME',path:'/isError'}]};
  for(const [fixture,outcome,opposite] of [
    [{content:[]},'success','tool-error'],
    [{content:[],isError:false},'success','tool-error'],
    [{content:[{type:'text',text:'synthetic-payload'}],isError:true},'tool-error','success'],
  ] as const) {
    writeFileSync(file,JSON.stringify(fixture));
    const matched=run('--expect-outcome',outcome,'-',file);
    assert.equal(matched.status,0,matched.stderr);
    assert.deepEqual(JSON.parse(matched.stdout),{findings:[]});
    assert.equal(run('-',file).status,0);
    const wrong=run('--expect-outcome',opposite,'-',file);
    assert.equal(wrong.status,1,wrong.stderr);
    assert.deepEqual(JSON.parse(wrong.stdout),mismatch);
    assert.doesNotMatch(wrong.stdout+wrong.stderr,/synthetic-payload/);
  }
});

test('expected outcome combines with warnings and success-schema validation',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const schema=join(dir,'schema.json');
  const file=join(dir,'result.json');
  writeFileSync(schema,JSON.stringify({type:'object',required:['ok'],properties:{ok:{type:'boolean'}}}));
  writeFileSync(file,JSON.stringify({content:[],structuredContent:{ok:true}}));
  const warn=run('--expect-outcome','success',schema,file);
  const strict=run('--fail-on-warning','--expect-outcome','success',schema,file);
  assert.equal(warn.status,0,warn.stderr);
  assert.equal(strict.status,1,strict.stderr);
  assert.equal(strict.stdout,warn.stdout);
  writeFileSync(file,JSON.stringify({content:[],structuredContent:{ok:'not-a-boolean'}}));
  const invalid=run('--expect-outcome','success',schema,file);
  assert.equal(invalid.status,1);
  assert.ok(invalid.stdout.includes('SCHEMA_type'));
  writeFileSync(file,JSON.stringify({content:[],isError:true}));
  assert.equal(run('--expect-outcome','tool-error','--fail-on-warning',schema,file).status,0);
});

test('malformed input and invalid or duplicate options keep exit status 2',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  writeFileSync(file,'{');
  const invalid=run('--expect-outcome','success','-',file);
  assert.equal(invalid.status,2);
  assert.equal(invalid.stdout,'');
  writeFileSync(file,'{"content":[null],"isError":true}');
  const badContent=run('--expect-outcome','success','-',file);
  assert.equal(badContent.status,1);
  assert.deepEqual(JSON.parse(badContent.stdout),{findings:[{severity:'error',code:'INVALID_CONTENT'}]});
  for (const flags of [
    ['--expect-outcome'],['--expect-outcome','unexpected'],
    ['--expect-outcome','tool-error','--expect-outcome','success'],
    ['--fail-on-warning','--fail-on-warning'],
  ]) {
    const result=run(...flags,'-',file);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Usage:/);
  }
});
