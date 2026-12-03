import assert from 'node:assert/strict';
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
