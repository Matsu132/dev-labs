import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name + '.json', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
const binding = ['--catalog', 'sample', fixture('catalog')];
function make(t) {
  const dir = mkdtempSync(join(tmpdir(), 'eval catalog consistency '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (name, value) => {
    const path = join(dir, name + '.json');
    writeFileSync(path, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
    return path;
  };
}

test('consistent bindings pass, and an omitted allowlist is not explicitly empty', () => {
  const result = run(fixture('consistent'), ...binding);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { status: 'consistent', findings: [] });
});

test('reports stale references, duplicate tasks, missing/unknown checkers and a tool-use checker without tools', () => {
  const result = run(fixture('stale'), ...binding);
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /unknown-kind|fixtures/);
  assert.deepEqual(JSON.parse(result.stdout), { status: 'findings', findings: [
    { code: 'TOOL_UNKNOWN', taskIndex: 0, taskId: 'alpha', server: 'sample', tool: 'stale_tool' },
    { code: 'DUPLICATE_TASK_ID', taskIndex: 1, taskId: 'alpha', server: 'sample' },
    { code: 'CHECKER_KIND_MISSING', taskIndex: 1, taskId: 'alpha', server: 'sample' },
    { code: 'CATALOG_UNKNOWN', taskIndex: 2, taskId: 'beta', server: 'unbound' },
    { code: 'PROMPT_NOT_DECLARED', taskIndex: 3, taskId: 'gamma', server: 'sample' },
    { code: 'CHECKER_KIND_UNKNOWN', taskIndex: 3, taskId: 'gamma', server: 'sample' },
    { code: 'TOOL_CHECKER_WITHOUT_ALLOWED_TOOLS', taskIndex: 4, taskId: 'delta', server: 'sample' },
  ] });
});

test('missing catalogs are unknown; an explicit empty catalog has known absence', (t) => {
  const result = run(fixture('consistent'));
  assert.equal(result.status, 3);
  const report = JSON.parse(result.stdout);
  assert.equal(report.status, 'unknown');
  assert.equal(report.findings.length, 3);
  assert.ok(report.findings.every(({ code }) => code === 'CATALOG_UNKNOWN'));
  const empty = make(t)('catalog', { tools: [] });
  const mismatch = run(fixture('consistent'), '--catalog', 'sample', empty);
  assert.equal(mismatch.status, 1);
  assert.deepEqual(JSON.parse(mismatch.stdout).findings.map(({ code }) => code), ['TOOL_UNKNOWN']);
});

test('tool references are case-sensitive and never borrowed from another saved server', (t) => {
  const write = make(t);
  const tasks = write('tasks', { tasks: [
    { id: 'first', server: 'sample', promptPresent: true, checkerKind: 'tool-use', allowedTools: ['fixture_lookup', 'FIXTURE_LOOKUP'] },
    { id: 'second', server: 'other', promptPresent: true, checkerKind: 'tool-use', allowedTools: ['fixture_lookup'] },
  ] });
  const other = write('other', { tools: [{ name: 'FIXTURE_LOOKUP' }] });
  const args = ['--catalog', 'other', other];
  const result = run(tasks, ...binding, ...args);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, run(tasks, ...args, ...binding).stdout);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(({ server, tool }) => ({ server, tool })), [
    { server: 'sample', tool: 'FIXTURE_LOOKUP' }, { server: 'other', tool: 'fixture_lookup' },
  ]);
});

test('malformed and oversized inputs give a fixed diagnostic without partial output', (t) => {
  const write = make(t);
  for (const value of ['invalid synthetic JSON', Buffer.from([0xff]), ' '.repeat(256 * 1024 + 1), { tasks: [] }]) {
    const result = run(write('bad-input', value), ...binding);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_INPUT: expected bounded local task and catalog fixtures\n');
  }
  assert.equal(run(fixture('consistent'), ...binding, ...binding).status, 2);
  assert.equal(run(fixture('consistent'), '--catalog', 'sample', write('not-catalog', {})).status, 2);
});
