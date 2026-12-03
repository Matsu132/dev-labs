import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const run = (input, ...flags) => spawnSync(process.execPath, [cli,'--format','json',...flags], {
  input, encoding:'utf8', timeout:5000,
});

const expectedFinding = {
  code:'EXPECTED_GROUP', path:'$.resourceTemplates', message:'Expected this as the only catalog group',
};

test('every supported group can be expected as an empty list from a regular file', t => {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-expected-group-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'fixture.json');
  for (const group of ['tools','resources','prompts','resourceTemplates']) {
    writeFileSync(file, JSON.stringify({[group]:[],nextCursor:'ignored-by-this-check'}));
    const result = run(undefined,'--expect-group',group,file);
    assert.equal(result.status,0,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout),{findings:[]});
  }
});

test('wrong and mixed groups fail under the opt-in, not under default linting', () => {
  for (const fixture of [{resources:[]},{resourceTemplates:[],tools:[]}]) {
    const source = JSON.stringify(fixture);
    const original = run(source,'-');
    assert.equal(original.status,0,original.stderr);
    const selected = run(source,'--expect-group','resourceTemplates','-');
    assert.equal(selected.status,1,selected.stderr);
    assert.deepEqual(JSON.parse(selected.stdout),{findings:[expectedFinding]});
  }
});

test('Inspector stdin preserves envelope metadata while checking exactly one inner group', () => {
  const flags = ['--input-format','inspector-json','--expect-group','resourceTemplates','-'];
  const result = run('{"result":{"resourceTemplates":[],"nextCursor":"synthetic"},"appInfo":{"tools":[]}}',...flags);
  assert.equal(result.status,0,result.stderr);
  const wrong = run('{"result":{"resources":[]},"appInfo":{"resourceTemplates":[]}}',...flags);
  assert.equal(wrong.status,1,wrong.stderr);
  assert.deepEqual(JSON.parse(wrong.stdout),{findings:[expectedFinding]});
  const malformed = run('{"result":{"resourceTemplates":"invalid"}}',...flags);
  assert.equal(malformed.status,2);
  assert.equal(malformed.stdout,'');
});

test('invalid and duplicate expected-group arguments retain the usage exit code', () => {
  for (const flags of [['--expect-group'],['--expect-group','other','-'],
    ['--expect-group','tools','--expect-group','resources','-']]) {
    const result = run('{"tools":[]}',...flags);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
  }
});
