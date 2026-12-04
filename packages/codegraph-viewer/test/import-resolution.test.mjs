import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../dist/import-resolution.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
function fixture(t,contents){
  const root=mkdtempSync(join(tmpdir(),'codegraph-resolution-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const [name,value] of Object.entries(contents)){
    const full=join(root,name);
    mkdirSync(dirname(full),{recursive:true});
    writeFileSync(full,value);
  }
  return root;
}
function report(...args){
  const result=run(...args);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout);
}

test('reports resolver success, both configured alias cases and literal source order',t=>{
  const root=fixture(t,{
    'tsconfig.json':JSON.stringify({compilerOptions:{paths:{'@pkg/*/entry':['./lib/*']}}}),
    'main.ts':"import './local';\nimport '@pkg/ready/entry';\nimport '@pkg/missing/entry';\nimport '@pkg/ready/other';\nimport './local';\n",
    'local.ts':'export {};',
    'lib/ready.ts':'export {};',
  });
  assert.deepEqual(report(root,'main.ts','1'),{
    file:'main.ts',ordinal:1,location:{line:1,column:8},kind:'import',typeOnly:false,
    stage:'RELATIVE_SPECIFIER',outcome:'RESOLVED_IN_GRAPH',target:'local.ts',
  });
  assert.deepEqual(report(root,'main.ts','2'),{
    file:'main.ts',ordinal:2,location:{line:2,column:8},kind:'import',typeOnly:false,
    stage:'CONFIGURED_ALIAS_PATTERN',outcome:'RESOLVED_IN_GRAPH',target:'lib/ready.ts',
  });
  assert.equal(report(root,'main.ts','3').outcome,'NO_INDEXED_ALIAS_TARGET');
  const mismatch=report(root,'main.ts','4');
  assert.equal(mismatch.stage,'BARE_SPECIFIER');
  assert.equal(mismatch.outcome,'NO_MATCHING_ALIAS_PATTERN');
  assert.equal(mismatch.target,undefined);
  assert.equal(report(root,'main.ts','5').location.line,5);
});

test('distinguishes file outside the scan, explicitly excluded directories and unknown ordinal',t=>{
  const root=fixture(t,{
    'main.ts':"import '../outside-label';\nimport './ignored/module';\nimport './missing';",
    'ignored/module.ts':'export {};',
  });
  const outside=run(root,'main.ts','1');
  assert.equal(outside.status,0,outside.stderr);
  assert.equal(JSON.parse(outside.stdout).outcome,'RELATIVE_TARGET_OUTSIDE_ROOT');
  assert.doesNotMatch(outside.stdout,/outside-label|codegraph-resolution-/);
  assert.equal(report(root,'main.ts','2').target,'ignored/module.ts');
  assert.equal(report(root,'main.ts','2','--exclude-dir','ignored').outcome,'TARGET_UNDER_EXCLUDED_DIRECTORY');
  assert.equal(report(root,'main.ts','3').outcome,'NO_INDEXED_RELATIVE_TARGET');
  for(const args of [['main.ts','4'],['./main.ts','1'],['main.ts','1e3']]){
    const invalid=run(root,...args);
    assert.equal(invalid.status,1,invalid.stderr);
    assert.equal(invalid.stdout,'');
  }
});

test('treats decoded backslashes as directory separators for ordinary relative targets',t=>{
  const root=fixture(t,{
    'main.ts':`import ${JSON.stringify('./ignored/module'.replaceAll('/','\\'))};`,
    'ignored/module.ts':'export {};',
  });
  const included=report(root,'main.ts','1');
  assert.equal(included.stage,'RELATIVE_SPECIFIER');
  assert.equal(included.target,'ignored/module.ts');
  const skipped=report(root,'main.ts','1','--exclude-dir','ignored');
  assert.equal(skipped.outcome,'TARGET_UNDER_EXCLUDED_DIRECTORY');
  assert.equal(skipped.target,undefined);
});
