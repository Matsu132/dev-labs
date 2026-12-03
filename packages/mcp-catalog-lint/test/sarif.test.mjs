import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath,URL} from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.js',import.meta.url));
const run = (input,...args)=>spawnSync(process.execPath,[cli,...args],{input,encoding:'utf8',timeout:5000});

test('SARIF emits one clean logical report without changing exit status', () => {
  const result=run('{"tools":[]}','--format','sarif','-');
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout.trim().split('\n').length,1);
  assert.deepEqual(JSON.parse(result.stdout),{
    $schema:'https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/schemas/sarif-schema-2.1.0.json',
    version:'2.1.0',
    runs:[{tool:{driver:{name:'mcp-catalog-lint',rules:[]}},results:[]}],
  });
});

test('SARIF keeps stable rule IDs and logical JSON paths without values or file locations', t => {
  const dir=mkdtempSync(join(tmpdir(),'catalog-sarif-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'PRIVATE-FILE-MARKER.json');
  const document=JSON.stringify({result:{resources:[
    {name:'PRIVATE-NAME-MARKER'}, {name:'PRIVATE-NAME-MARKER'}, {name:'other'},
  ]}});
  writeFileSync(file,document);
  const opts=['--input-format','inspector-json','--format','sarif'];
  const result=run(undefined,...opts,file);
  assert.equal(result.status,1,result.stderr);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,run(document,...opts,'-').stdout);
  const report=JSON.parse(result.stdout).runs[0];
  assert.deepEqual(report.tool.driver.rules,[{id:'DUPLICATE_NAME'},{id:'URI'}]);
  assert.deepEqual(report.results.map(f=>[f.ruleId,f.locations]),[
    ['URI',[{logicalLocations:[{fullyQualifiedName:'$.resources[0].uri'}]}]],
    ['DUPLICATE_NAME',[{logicalLocations:[{fullyQualifiedName:'$.resources[1].name'}]}]],
    ['URI',[{logicalLocations:[{fullyQualifiedName:'$.resources[1].uri'}]}]],
    ['URI',[{logicalLocations:[{fullyQualifiedName:'$.resources[2].uri'}]}]],
  ]);
  assert.doesNotMatch(result.stdout,/PRIVATE-|physicalLocation|startLine|artifactLocation/);
});

test('invalid SARIF invocations or malformed input have stderr only and no partial document', () => {
  for(const [source,args] of [
    ['{',['--format','sarif','-']],
    ['{"tools":[]}', ['--format','sarif','--format','json','-']],
    ['{"tools":[]}', ['--format','unsupported','-']],
  ]){
    const result=run(source,...args);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.notEqual(result.stderr,'');
  }
});
