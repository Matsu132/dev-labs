import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding: 'utf8', timeout: 5000});
function fixture(t, content) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-lint-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = join(dir, 'catalog.json');
  writeFileSync(file, content);
  return file;
}

test('JSON format emits one object for a clean catalog', t => {
  const res = run('--format', 'json', fixture(t, '{"tools":[]}'));
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.stdout.trim().split('\n').length, 1);
  assert.deepEqual(JSON.parse(res.stdout), {findings: []});
  assert.equal(res.stderr, '');
});

test('JSON format preserves code, path, and message and exits 1 on findings', t => {
  const file = fixture(t, '{"resources":[{"name":"example"}]}');
  const res = run(file, '--format', 'json');
  assert.equal(res.status, 1, res.stderr);
  assert.deepEqual(JSON.parse(res.stdout), {findings: [
    {code: 'URI', path: '$.resources[0].uri', message: 'Resource URI required'},
  ]});
  assert.equal(res.stderr, '');
});

test('JSON format leaves stdout empty for bad input or arguments', t => {
  const file = fixture(t, '{');
  for (const args of [
    ['--format', 'json', file],
    ['--format', 'json', file + '.missing'],
    ['--format', 'xml', file],
    ['--format', 'json', '--format', 'text', file],
  ]) {
    const res = run(...args);
    assert.equal(res.status, 2);
    assert.equal(res.stdout, '');
    assert.notEqual(res.stderr, '');
  }
});

test('default text output and exit codes are unchanged', t => {
  const clean = run(fixture(t, '{"tools":[]}'));
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.stdout, 'Catalog lint passed\n');
  const findings = run(fixture(t, '{"resources":[{"name":"example"}]}'));
  assert.equal(findings.status, 1, findings.stderr);
  assert.equal(findings.stdout, 'URI $.resources[0].uri: Resource URI required\n');
});

test('Inspector input is opt-in and accepts each catalog group, including empty lists', t => {
  for (const group of ['tools', 'resources', 'prompts']) {
    const file = fixture(t, JSON.stringify({result: {[group]: []}, appInfo: {name: 'example'}}));
    const explicit = run('--input-format', 'inspector-json', '--format', 'json', file);
    assert.equal(explicit.status, 0, explicit.stderr);
    assert.deepEqual(JSON.parse(explicit.stdout), {findings: []});
    const bare = run('--format', 'json', file);
    assert.equal(bare.status, 1);
    assert.equal(JSON.parse(bare.stdout).findings[0].code, 'ROOT');
  }
});

test('Inspector input uses existing lint rules without changing report paths', t => {
  const file = fixture(t, '{"result":{"resources":[{"name":"example"}]}}');
  const res = run(file, '--input-format', 'inspector-json', '--format', 'json');
  assert.equal(res.status, 1, res.stderr);
  assert.deepEqual(JSON.parse(res.stdout), {findings: [
    {code: 'URI', path: '$.resources[0].uri', message: 'Resource URI required'},
  ]});
});

test('Inspector input rejects malformed, unrelated, or missing result data', t => {
  for (const value of ['{', '{"tools":[]}', '{"result":null}', '{"result":[]}',
    '{"result":{"content":[]}}', '{"result":{"tools":{},"prompts":[]}}']) {
    const res = run('--input-format', 'inspector-json', '--format', 'json', fixture(t, value));
    assert.equal(res.status, 2);
    assert.equal(res.stdout, '');
    assert.notEqual(res.stderr, '');
  }
});

test('snapshot input remains explicit if desired and invalid input flags are rejected', t => {
  const file = fixture(t, '{"tools":[]}');
  assert.equal(run('--input-format', 'snapshot', file).status, 0);
  for (const args of [['--input-format', 'unknown', file], ['--input-format'],
    ['--input-format', 'snapshot', '--input-format', 'inspector-json', file]]) {
    const res = run(...args);
    assert.equal(res.status, 2);
    assert.equal(res.stdout, '');
  }
});

test('resource templates are linted through both normalized and Inspector inputs', t => {
  const catalog = { resourceTemplates: [{ name: 'doc', uriTemplate: 'docs:///{id}' }, { name: 'doc' }] };
  const normalized = run('--format', 'json', fixture(t, JSON.stringify(catalog)));
  const wrapped = run('--input-format', 'inspector-json', '--format', 'json', fixture(t, JSON.stringify({ result: catalog })));
  for (const result of [normalized, wrapped]) {
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(JSON.parse(result.stdout).findings.map(({ code, path }) => [code, path]), [
      ['URI_TEMPLATE', '$.resourceTemplates[1].uriTemplate'],
    ]);
  }
  assert.equal(run('--input-format', 'inspector-json', fixture(t, '{"result":{"resourceTemplates":[]}}')).status, 0);
});

const pipe = (input, ...args) => spawnSync(process.execPath, [cli, ...args], {input, encoding: 'utf8', timeout: 5000});

test('explicit stdin works in snapshot and Inspector modes without changing reports', t => {
  const clean = pipe('{"tools":[]}', '-');
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.stdout, 'Catalog lint passed\n');
  const source = '{"result":{"resources":[{"name":"café"}]}}';
  const options = ['--input-format', 'inspector-json', '--format', 'json'];
  const streamed = pipe(source, ...options, '-');
  const named = run(...options, fixture(t, source));
  assert.equal(named.status, 1, named.stderr);
  assert.equal(streamed.status, named.status, streamed.stderr);
  assert.equal(streamed.stdout, named.stdout);
  assert.equal(streamed.stderr, '');
  assert.equal(pipe('{"tools":[]}').status, 2);
});

test('invalid stdin leaves stdout empty and never echoes fixture text', () => {
  for (const [text, args] of [
    ['', ['-']],
    ['private-fragment-invalid', ['--format', 'json', '-']],
    ['{"private-fragment":[]}', ['--input-format', 'inspector-json', '-']],
    [Buffer.from([0x7b, 0xff, 0x7d]), ['-']],
  ]) {
    const result = pipe(text, ...args);
    assert.equal(result.status, 2, String(result.error));
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'Unable to parse stdin catalog: expected a readable UTF-8 JSON document in the selected input format\n');
  }
});

test('stdin limit counts bytes, accepts the boundary, and does not restrict files', t => {
  const cap = 1_048_576;
  const source = '{"tools":[],"description":"🧪"}';
  const boundary = source + ' '.repeat(cap - Buffer.byteLength(source));
  assert.equal(pipe(boundary, '-').status, 0);
  const oversized = boundary + ' ';
  const excess = pipe(oversized, '--format', 'json', '-');
  assert.equal(excess.status, 2, String(excess.error));
  assert.equal(excess.stdout, '');
  assert.equal(excess.stderr, 'Unable to parse stdin catalog: input exceeds 1048576 bytes\n');
  assert.equal(run(fixture(t, oversized)).status, 0);
});

test('output schema profiles are opt-in and combine with stdin and Inspector mode', t => {
  const tools = [{name:'test', inputSchema:{type:'object'}, outputSchema:{type:'array'}}];
  const named = fixture(t, JSON.stringify({tools}));
  const legacy = run('--format', 'json', named);
  assert.equal(legacy.status, 1);
  assert.deepEqual(JSON.parse(legacy.stdout).findings.map(f => f.code), ['OUTPUT_SCHEMA']);
  assert.equal(run('--output-schema-profile', 'legacy', named).status, 1);
  const modern = pipe(JSON.stringify({result:{tools}}), '--output-schema-profile', '2026-07-28', '--input-format', 'inspector-json', '--format', 'json', '-');
  assert.equal(modern.status, 0, modern.stderr);
  assert.deepEqual(JSON.parse(modern.stdout), {findings:[]});
  const invalid = run('--output-schema-profile', 'unexpected', named);
  assert.equal(invalid.status, 2);
  assert.equal(invalid.stdout, '');
  assert.equal(run('--output-schema-profile', 'legacy', '--output-schema-profile', '2026-07-28', named).status, 2);
});

test('duplicate static resource URIs produce stable redacted findings in snapshots and Inspector input', t => {
  const uri = 'private://cli-fixture';
  const catalog = {resources:[{name:'first',uri},{name:'second',uri}]};
  const report = { findings:[{code:'DUPLICATE_URI',path:'$.resources[1].uri',message:'Duplicate URI within static resources'}] };
  for (const result of [
    run('--format', 'json', fixture(t, JSON.stringify(catalog))),
    pipe(JSON.stringify({result:catalog}), '--input-format', 'inspector-json', '--format', 'json', '-'),
  ]) {
    assert.equal(result.status, 1, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), report);
    assert.equal(result.stderr, '');
  }
});

test('file errors are distinct and never echo local paths or input fragments', t => {
  const allFormats = [
    { args: [], valid: '{"tools":[]}' },
    { args: ['--input-format', 'inspector-json'], valid: '{"result":{"tools":[]}}' },
  ];
  const parseMessage = 'Unable to parse catalog file: expected JSON in the selected input format\n';
  for (const {args, valid} of allFormats) {
    const good = fixture(t, valid);
    const malformed = fixture(t, 'private-fragment-a19');
    const miss = good + '.private-path-b42';
    const ok = run(...args, '--format', 'json', good);
    assert.equal(ok.status, 0, ok.stderr);
    assert.deepEqual(JSON.parse(ok.stdout), {findings: []});
    assert.equal(ok.stderr, '');

    const invalid = run(...args, '--format', 'json', malformed);
    assert.equal(invalid.status, 2);
    assert.equal(invalid.stdout, '');
    assert.equal(invalid.stderr, parseMessage);
    const unreadable = run(...args, '--format', 'json', miss);
    assert.equal(unreadable.status, 2);
    assert.equal(unreadable.stdout, '');
    assert.equal(unreadable.stderr, 'Unable to read catalog file\n');
  }
  const wrongEnvelope = fixture(t, '{"result":{"private-envelope-c51":[]}}');
  const wrongResult = run('--input-format', 'inspector-json', wrongEnvelope);
  assert.equal(wrongResult.status, 2);
  assert.equal(wrongResult.stdout, '');
  assert.equal(wrongResult.stderr, parseMessage);
});
