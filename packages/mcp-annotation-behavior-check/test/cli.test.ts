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

test('repeat evidence is an opt-in exit policy in both single and batch modes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-repeat-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [missing,observed,unrelated,broken]=['missing.json','observed.json','unrelated.json','broken.json'].map(name=>join(dir,name));
  const claimsIdempotent={annotations:{readOnlyHint:false,idempotentHint:true},before:{},after:{synthetic:'redacted-fixture-value'}};
  writeFileSync(missing,JSON.stringify(claimsIdempotent));
  writeFileSync(observed,JSON.stringify({...claimsIdempotent,afterRepeat:claimsIdempotent.after}));
  writeFileSync(unrelated,JSON.stringify({annotations:{},before:{},after:{}}));
  writeFileSync(broken,'{');
  const flag='--require-repeat-evidence';
  const ordinary=run(missing);
  const strict=run(flag,missing);
  assert.equal(ordinary.status,0);
  assert.equal(strict.status,1);
  assert.equal(strict.stdout,ordinary.stdout);
  assert.deepEqual(JSON.parse(strict.stdout),{findings:[{severity:'warning',code:'REPEAT_NOT_OBSERVED'}]});
  assert.equal(run(flag,observed).status,0);
  const other=run(flag,unrelated);
  assert.equal(other.status,0);
  assert.match(other.stdout,/READ_ONLY_UNSPECIFIED/);
  const ordinaryBatch=run('--batch',observed,missing,unrelated);
  const strictBatch=run(flag,'--batch',observed,missing,unrelated);
  assert.equal(ordinaryBatch.status,0);
  assert.equal(strictBatch.status,1);
  assert.equal(ordinaryBatch.stdout,strictBatch.stdout);
  const invalidBatch=run(flag,'--batch',missing,broken,observed);
  assert.equal(invalidBatch.status,2);
  assert.deepEqual(JSON.parse(invalidBatch.stdout),{results:[
    {index:0,findings:[{severity:'warning',code:'REPEAT_NOT_OBSERVED'}]},
    {index:1,findings:[invalid]},
    {index:2,findings:[]},
  ]});
  assert.doesNotMatch(invalidBatch.stdout,/redacted-fixture-value/);
});

test('fixture bytes are bounded while exact-size files and later batch entries are checked',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-bounds-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [exact,oversized]=['exact.json','private-path.json'].map(name=>join(dir,name));
  const marker='秘密-fixture-contents';
  const payload=JSON.stringify({annotations:{readOnlyHint:true},before:{},after:{},extra:marker});
  const padding=' '.repeat(1024*1024-Buffer.byteLength(payload,'utf8'));
  writeFileSync(exact,payload+padding);
  writeFileSync(oversized,payload+padding+' ');
  const atLimit=run(exact);
  assert.equal(atLimit.status,0);
  assert.deepEqual(JSON.parse(atLimit.stdout),{findings:[]});
  const over=run(oversized);
  assert.equal(over.status,2);
  assert.equal(over.stdout,'');
  assert.equal(over.stderr.trim(),'INVALID_FIXTURE');
  const mixed=run('--batch',oversized,exact);
  assert.equal(mixed.status,2);
  assert.equal(mixed.stderr,'');
  assert.deepEqual(JSON.parse(mixed.stdout),{results:[{index:0,findings:[invalid]},{index:1,findings:[]}]});
  assert.doesNotMatch(over.stderr+mixed.stdout,/private-path|fixture-contents|秘密/);
});

test('batch count allows 64 fixtures and rejects 65 without opening them',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-count-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture.json');
  writeFileSync(file,clean);
  const atLimit=run('--batch',...Array<string>(64).fill(file));
  assert.equal(atLimit.status,0);
  assert.deepEqual(JSON.parse(atLimit.stdout),{
    results:Array.from({length:64},(_,index)=>({index,findings:[]})),
  });
  const over=run('--batch',...Array<string>(65).fill(join(dir,'private-missing.json')));
  assert.equal(over.status,2);
  assert.equal(over.stdout,'');
  assert.equal(over.stderr.trim(),'INVALID_BATCH_COUNT');
});

test('explicit read-only declaration policy accepts either Boolean and preserves reports',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-read-only-policy-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [missing,readonly,write,invalidHint,missingRepeat]=
    ['missing.json','readonly.json','write.json','invalid.json','missing-repeat.json'].map(name=>join(dir,name));
  for(const [file,annotations] of [
    [missing,{}],[readonly,{readOnlyHint:true}],[write,{readOnlyHint:false}],
    [invalidHint,{readOnlyHint:'false'}],[missingRepeat,{readOnlyHint:false,idempotentHint:true}],
  ] as const)writeFileSync(file,JSON.stringify({annotations,before:{},after:{}}));
  const flag='--require-readonly-declaration', repeat='--require-repeat-evidence';
  const normal=run(missing),strict=run(flag,missing);
  assert.equal(normal.status,0);
  assert.equal(strict.status,1);
  assert.equal(strict.stdout,normal.stdout);
  assert.deepEqual(JSON.parse(strict.stdout),{findings:[{severity:'warning',code:'READ_ONLY_UNSPECIFIED'}]});
  assert.equal(run(flag,'--batch',readonly,write).status,0);
  assert.equal(run(flag,missingRepeat).status,0);
  assert.equal(run(flag,repeat,missingRepeat).status,1);
  assert.equal(run(repeat,flag,missing).status,1);
  const mixed=run(flag,repeat,'--batch',missing,invalidHint,missingRepeat);
  assert.equal(mixed.status,2);
  assert.deepEqual(JSON.parse(mixed.stdout),{results:[
    {index:0,findings:[{severity:'warning',code:'READ_ONLY_UNSPECIFIED'}]},
    {index:1,findings:[invalid]},
    {index:2,findings:[{severity:'warning',code:'REPEAT_NOT_OBSERVED'}]},
  ]});
  assert.equal(run(flag,flag,write).status,2);
});

test('later repeat snapshots expose mutations once and preserve older fixtures',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-sequence-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture.json');
  const prior={resource:1};
  function check(fixture:unknown){
    writeFileSync(file,JSON.stringify(fixture));
    return run('--require-repeat-evidence',file);
  }
  const base={annotations:{readOnlyHint:true},before:prior,after:prior};
  const readOnly=check({...base,afterRepeats:[prior,{resource:'sensitive-second-repeat'},{resource:3}]});
  assert.equal(readOnly.status,1,readOnly.stderr);
  assert.deepEqual(JSON.parse(readOnly.stdout),{findings:[changed]});
  assert.doesNotMatch(readOnly.stdout+readOnly.stderr,/sensitive|resource/);
  const writable={...base,annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true}};
  const later=check({...writable,afterRepeats:[prior,{},{}]});
  assert.equal(later.status,1,later.stderr);
  assert.deepEqual(JSON.parse(later.stdout),{findings:[
    {severity:'error',code:'NON_ADDITIVE_CHANGE'},
    {severity:'error',code:'NON_IDEMPOTENT_CHANGE'},
  ]});
  const additive={...base,annotations:{readOnlyHint:false,destructiveHint:false}};
  assert.deepEqual(JSON.parse(check({...additive,afterRepeats:[{...prior,firstRepeat:1},prior]}).stdout),{
    findings:[{severity:'error',code:'NON_ADDITIVE_CHANGE'}],
  });
  assert.equal(check({...writable,afterRepeats:[prior,prior]}).status,0);
  assert.equal(check({...writable,afterRepeat:prior}).status,0);
  assert.equal(check({...writable,afterRepeats:Array<unknown>(32).fill(prior)}).status,0);
  for(const afterRepeats of [null,[],[prior,[]],Array<unknown>(33).fill(prior)]){
    const result=check({...writable,afterRepeats});
    assert.equal(result.status,2);
    assert.deepEqual(JSON.parse(result.stdout),{findings:[invalid]});
  }
  const ambiguous=check({...writable,afterRepeat:prior,afterRepeats:[prior]});
  assert.equal(ambiguous.status,2);
  assert.deepEqual(JSON.parse(ambiguous.stdout),{findings:[invalid]});
});

test('explicit expected finding only changes single-fixture exit status',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-expected-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const fixture=join(dir,'fixture.json');
  const flag='--expect-finding';
  const readOnly='READ_ONLY_MUTATION';
  writeFileSync(fixture,violation);
  const ordinary=run(fixture);
  const accepted=run(flag,readOnly,fixture);
  assert.equal(ordinary.status,1);
  assert.equal(accepted.status,0,accepted.stderr);
  assert.equal(accepted.stdout,ordinary.stdout);
  assert.equal(accepted.stderr,'');
  assert.equal(run(flag,'NON_ADDITIVE_CHANGE',fixture).status,1);
  writeFileSync(fixture,clean);
  assert.equal(run(flag,readOnly,fixture).status,1);
});

test('expected finding rejects additional violations or warnings enforced by policy',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-expected-mixed-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const sample=join(dir,'fixture.json');
  const flag='--expect-finding';
  writeFileSync(sample,JSON.stringify({
    annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true},
    before:{resource:1},after:{},afterRepeats:[{resource:2}],
  }));
  const extraError=run(flag,'NON_ADDITIVE_CHANGE',sample);
  assert.equal(extraError.status,1);
  assert.deepEqual(JSON.parse(extraError.stdout),{findings:[
    {severity:'error',code:'NON_ADDITIVE_CHANGE'},{severity:'error',code:'NON_IDEMPOTENT_CHANGE'},
  ]});
  writeFileSync(sample,JSON.stringify({annotations:{idempotentHint:true},before:{},after:{}}));
  const warning=run(flag,'REPEAT_NOT_OBSERVED',sample);
  assert.equal(warning.status,0,warning.stderr);
  const enforced=run('--require-readonly-declaration',flag,'REPEAT_NOT_OBSERVED',sample);
  assert.equal(enforced.status,1);
  assert.equal(enforced.stdout,warning.stdout);
});

test('expected finding never masks invalid input and is unavailable in batch mode',t=>{
  const dir=mkdtempSync(join(tmpdir(),'annotation-expected-invalid-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const fixture=join(dir,'fixture.json');
  const flag='--expect-finding';
  const code='READ_ONLY_MUTATION';
  writeFileSync(fixture,'{}');
  const invalidFixture=run(flag,code,fixture);
  assert.equal(invalidFixture.status,2);
  assert.deepEqual(JSON.parse(invalidFixture.stdout),{findings:[invalid]});
  writeFileSync(fixture,'{');
  assert.equal(run(flag,code,fixture).status,2);
  assert.equal(run(flag,'INVALID_FIXTURE',fixture).status,2);
  assert.equal(run(flag,'UNKNOWN',fixture).status,2);
  assert.equal(run(flag,code,flag,code,fixture).status,2);
  assert.equal(run(flag,code,'--batch',fixture,fixture).status,2);
  assert.equal(run(flag).status,2);
});
