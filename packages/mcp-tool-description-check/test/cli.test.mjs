import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url));
const run = path => spawnSync(process.execPath, [cli, path], {encoding:'utf8'});
async function fixture(t, data) {
  const dir = await mkdtemp(join(tmpdir(), 'tool-editorial-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const path = join(dir, 'input.json');
  await writeFile(path, Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return run(path);
}
const codes = result => JSON.parse(result.stdout).findings.map(finding => finding.code);

test('well-written saved catalog runs via built CLI', () => {
  const result = run(fileURLToPath(new URL('../examples/catalog.json', import.meta.url)));
  assert.equal(result.status, 0);
  assert.deepEqual(codes(result), []);
});

test('reports separate heuristics without echoing descriptions or property names', async t => {
  const result = await fixture(t, {tools:[
    {name:'blank', description:' \n'},
    {name:'brief', description:'When needed.'},
    {name:'verbose', description:'When editing, use for ' + 'x'.repeat(1024)},
    {name:'neutral', description:'PRIVATE_DESCRIPTION calculates final totals.', inputSchema:{properties:{PRIVATE_KEY:{type:'string'}, documented:{description:'Shown locally.'}}}},
  ]});
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
  assert.deepEqual(codes(result), [
    'MISSING_TOOL_DESCRIPTION','SHORT_TOOL_DESCRIPTION','LONG_TOOL_DESCRIPTION','NO_USAGE_CUE','UNDOCUMENTED_PARAMETER',
  ]);
  assert.doesNotMatch(result.stdout, /PRIVATE_/u);
});

test('recognizes exact cross-tool matches and own standalone names, not substrings', async t => {
  const result = await fixture(t, {tools:[
    {name:'foo.bar', description:'Use for ordinary catalog entries with foo.bar.'},
    {name:'other-tool', description:'USE FOR  ordinary catalog entries with other-tool.'},
    {name:'literal', description:'Use for sorting literal.dot entries by month.'},
    {name:'distinct', description:'Use for sorting distinct.dot entries by month.'},
    {name:'foo', description:'Use for ordinary catalog entries with foo.bar.'},
    {name:'exact_a', description:'When listing documents, show only one section.'},
    {name:'exact_b', description:'When listing documents, show only one section.'},
  ]});
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings, ['foo.bar','other-tool','foo','exact_a','exact_b'].map(name => ({name, code:'NEAR_DUPLICATE_DESCRIPTION'})));
});

test('rejects oversized or invalid fixtures without data or paths in diagnostics', async t => {
  for(const input of [Buffer.alloc(1024*1024+1, 0x20), Buffer.from([0xFF]), {}, {tools:[{name:'private\\name'}]}, {tools:Array(1001).fill({name:'sample'})}]){
    const result = await fixture(t, input);
    assert.equal(result.status, 2);
    assert.equal(result.stderr, '');
    assert.deepEqual(JSON.parse(result.stdout), {findings:[{code:'INVALID_FIXTURE'}]});
  }
});
