import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
const run=(...args:string[])=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const clean=JSON.stringify({annotations:{readOnlyHint:true},before:{},after:{}});
const violation=JSON.stringify({annotations:{readOnlyHint:true},before:{},after:{a:'masked-fixture-value'}});
const changed={severity:'error',code:'READ_ONLY_MUTATION'};
const invalid={severity:'error',code:'INVALID_FIXTURE'};

test('batch reports every input in order and gives invalid input precedence',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-batch-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const files=['clean.json','violating.json','broken.json','missing.json','wrong-shape.json'].map(name=>join(dir,name));
  for(const [index,data] of [[0,clean],[1,violation],[2,'{'],[4,'{}']] as const)writeFileSync(files[index],data);
  const mixed=run('--batch',...files);
  assert.equal(mixed.status,2,mixed.stderr);
  assert.equal(mixed.stderr,'');
  assert.deepEqual(JSON.parse(mixed.stdout),{results:[
    {index:0,findings:[]},{index:1,findings:[changed]},{index:2,findings:[invalid]},
    {index:3,findings:[invalid]},{index:4,findings:[invalid]},
  ]});
  assert.ok(!mixed.stdout.includes(dir));
  assert.ok(!mixed.stdout.includes('masked-fixture-value'));
  assert.equal(run('--batch',files[0],files[0]).status,0);
  assert.equal(run('--batch',files[0],files[1]).status,1);
  assert.equal(run('--batch',files[0]).status,2);
});

test('the default one-file invocation preserves its JSON format',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-single-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture.json');
  writeFileSync(file,violation);
  const result=run(file);
  assert.equal(result.status,1,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{findings:[changed]});
  assert.equal(run(file,file).status,2);
});
