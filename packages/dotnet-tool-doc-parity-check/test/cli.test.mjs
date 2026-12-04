import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const packageId='Sample.Inert.Tools',cmd='inert-cli',assembly='inert-assembly';
const present=value=>({state:'present',value});
const absent={state:'absent'};
const metadata={packageId:present(packageId),toolCommandName:present(cmd),assemblyName:present(assembly)};
const docs=(launchCommand=cmd,installPackageId=packageId)=>({installPackageId,launchCommand});
function run(t,m,d){
  const dir=mkdtempSync(join(tmpdir(),'dotnet-parity-tests-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const args=[m,d].map((x,i)=>{
    const path=join(dir,'fixture'+i);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(r.stderr,'');
  for(const text of [dir,cmd,assembly,packageId]) assert.ok(!r.stdout.includes(text));
  return {status:r.status,...JSON.parse(r.stdout)};
}
const result=(commandSource,findings=[])=>({status:findings.length?1:0,state:findings.length?'findings':'matched',commandSource,findings:findings.map(code=>({code}))});
test('compares distinct explicit install and launch names and NuGet case-insensitive identifiers',t=>{
  assert.deepEqual(run(t,metadata,docs(cmd,packageId.toLowerCase())),result('explicit'));
  assert.deepEqual(run(t,metadata,docs(cmd.toUpperCase(),'Wrong.Package')),result('explicit',['PACKAGE_ID_MISMATCH','COMMAND_NAME_MISMATCH']));
});
test('uses a confirmed assembly default only if explicit command is known absent',t=>{
  assert.deepEqual(run(t,{...metadata,toolCommandName:absent},docs(assembly)),result('assembly-default'));
  assert.deepEqual(run(t,{...metadata,toolCommandName:{state:'unknown'}},docs(assembly)),result('unconfirmed',['LAUNCH_COMMAND_UNCONFIRMED']));
  assert.deepEqual(run(t,{...metadata,toolCommandName:undefined},docs(assembly)),result('unconfirmed',['LAUNCH_COMMAND_UNCONFIRMED']));
  assert.deepEqual(run(t,{...metadata,toolCommandName:absent,assemblyName:absent},docs(assembly)),result('unconfirmed',['ASSEMBLY_NAME_ABSENT_FOR_DEFAULT']));
});
test('reports missing documentation fields separately from absent or unknown package metadata',t=>{
  assert.deepEqual(run(t,{...metadata,packageId:absent},{}),result('explicit',['DOCUMENTED_PACKAGE_ID_MISSING','METADATA_PACKAGE_ID_ABSENT','DOCUMENTED_COMMAND_MISSING']));
  assert.deepEqual(run(t,{...metadata,packageId:undefined},docs()),result('explicit',['METADATA_PACKAGE_ID_UNCONFIRMED']));
});
test('rejects unsupported profiles, malformed literals, duplicate keys and oversize',t=>{
  assert.deepEqual(run(t,{...metadata,projectFile:'ignored'},docs()),{status:2,code:'INVALID_METADATA'});
  assert.deepEqual(run(t,{...metadata,toolCommandName:{state:'absent',value:cmd}},docs()),{status:2,code:'INVALID_METADATA_EVIDENCE',field:'toolCommandName'});
  assert.deepEqual(run(t,metadata,docs(cmd+'\n')),{status:2,code:'INVALID_DOCUMENTED_VALUE',field:'launchCommand'});
  assert.deepEqual(run(t,metadata,'{"launchCommand":"x","launchComman\\u0064":"y"}'),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'documentation'});
  assert.deepEqual(run(t,metadata,'x'.repeat(65537)),{status:2,code:'INVALID_INPUT'});
});
