import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const fixture=name=>fileURLToPath(new URL(name+'.json',import.meta.url));
const read=name=>JSON.parse(readFileSync(fixture(name),'utf8'));
function check(schema,result,status,expected){
  const run=spawnSync(process.execPath,['packages/mcp-result-contract-check/dist/src/cli.js',fixture(schema),fixture(result)],
    {cwd:repo,encoding:'utf8',timeout:5000});
  assert.ifError(run.error);
  assert.equal(run.status,status,run.stderr||run.stdout);
  assert.equal(run.stderr,'');
  assert.deepEqual(JSON.parse(run.stdout),{findings:expected});
}
for(const schema of ['draft-07','draft-2020-12']){
  test(schema+' agrees on the same valid tuple and the type of its second element',()=>{
    check(schema,'result-valid',0,[]);
    check(schema,'result-bad-second',1,[{severity:'error',code:'SCHEMA_type',path:'/parts/1'}]);
  });
}
test('the bad fixture changes only the second element, keeping the matching text',()=>{
  const valid=read('result-valid'),bad=read('result-bad-second');
  assert.deepEqual(bad.structuredContent,{parts:[valid.structuredContent.parts[0],String(valid.structuredContent.parts[1])]});
  for(const value of [valid,bad])assert.deepEqual(JSON.parse(value.content[0].text),value.structuredContent);
});
