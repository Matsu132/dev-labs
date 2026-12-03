import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name + '.jsonl', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
const make = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ag ui lifecycle '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (input) => {
    const path = join(dir, 'synthetic saved data.jsonl');
    writeFileSync(path, Array.isArray(input) ? input.map((row) => JSON.stringify(row)).join('\r\n') + '\r\n' : input);
    return path;
  };
};

test('accepts saved multi-message, tool, and success/error lifecycles', () => {
  const result = run(fixture('valid'));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [], notices: [] });
});

test('detects duplicate run, unrecognized type, unstarted IDs, invalid lines and missing/late terminals', () => {
  const result = run(fixture('invalid'));
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /synthetic|redacted example|UNKNOWN_PRIVATE_TYPE|Inert/);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [
    { code: 'DUPLICATE_RUN_START', line: 2 },
    { code: 'UNKNOWN_EVENT_TYPE', line: 3 },
    { code: 'TEXT_MESSAGE_WITHOUT_START', line: 4 },
    { code: 'TEXT_MESSAGE_WITHOUT_START', line: 5 },
    { code: 'TOOL_CALL_WITHOUT_START', line: 6 },
    { code: 'TOOL_CALL_WITHOUT_START', line: 7 },
    { code: 'TOOL_CALL_WITHOUT_START', line: 8 },
    { code: 'MALFORMED_LINE', line: 9 },
    { code: 'EVENT_AFTER_TERMINAL', line: 11 },
    { code: 'MISSING_RUN_TERMINAL', line: 12 },
  ], notices: [] });
});

test('RAW and CUSTOM are separate non-blocking notices; CRLF is accepted', (t) => {
  const result = run(make(t)([
    { type: 'RUN_STARTED', runId: 'sample' },
    { type: 'RAW', event: { kind: 'inert' } },
    { type: 'CUSTOM', name: 'inert', value: 'synthetic-data' },
    { type: 'RUN_ERROR', message: 'inert' },
  ]));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [], notices: [
    { code: 'RAW_EVENT_NOT_VALIDATED', line: 2 },
    { code: 'CUSTOM_EVENT_NOT_VALIDATED', line: 3 },
  ] });
});

test('no tracking leaks between sequential runs and wrong terminals do not close a run', (t) => {
  const result = run(make(t)([
    { type: 'RUN_STARTED', runId: 'first' },
    { type: 'TEXT_MESSAGE_START', messageId: 'only-first' },
    { type: 'RUN_FINISHED', runId: 'first' },
    { type: 'RUN_STARTED', runId: 'second' },
    { type: 'TEXT_MESSAGE_CONTENT', messageId: 'only-first' },
    { type: 'RUN_FINISHED', runId: 'third' },
    { type: 'STATE_DELTA', delta: [{ op: 'copy', path: '/example' }] },
  ]));
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'TEXT_MESSAGE_WITHOUT_START', line: 5 },
    { code: 'TERMINAL_RUN_MISMATCH', line: 6 },
    { code: 'INVALID_STATE_DELTA_SHAPE', line: 7 },
    { code: 'MISSING_RUN_TERMINAL', line: 4 },
  ]);
});

test('invalid UTF-8, empty captures, and size limits do not leak input', (t) => {
  const write = make(t);
  const line = run(write(Buffer.from([0xff, 0x0a])));
  assert.deepEqual(JSON.parse(line.stdout).findings, [{ code: 'MALFORMED_LINE', line: 1 }]);
  const empty = run(write(''));
  assert.deepEqual(JSON.parse(empty.stdout).findings, [{ code: 'EMPTY_STREAM', line: 1 }]);
  const big = run(write(' '.repeat(256 * 1024 + 1)));
  assert.equal(big.status, 2);
  assert.equal(big.stdout, '');
  assert.equal(big.stderr, 'INVALID_INPUT: expected one bounded local JSONL fixture\n');

});

test('long opaque run, message, and call IDs remain valid within line and file bounds', (t) => {
  const runId = 'synthetic-run-'.repeat(24);
  const messageId = 'synthetic-message-'.repeat(24);
  const toolCallId = 'synthetic-tool-'.repeat(24);
  const path = make(t)([
    { type: 'RUN_STARTED', runId },
    { type: 'TEXT_MESSAGE_START', messageId },
    { type: 'TEXT_MESSAGE_CONTENT', messageId },
    { type: 'TEXT_MESSAGE_END', messageId },
    { type: 'TOOL_CALL_START', toolCallId },
    { type: 'TOOL_CALL_ARGS', toolCallId },
    { type: 'TOOL_CALL_END', toolCallId },
    { type: 'TOOL_CALL_RESULT', toolCallId },
    { type: 'RUN_FINISHED', runId },
  ]);
  const result = run(path);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [], notices: [] });
});

test('line or count limits produce input errors before partial lifecycle inspection', (t) => {
  const write = make(t);
  const start = '{"type":"RUN_STARTED","runId":"sample"}';
  const step = '{"type":"STEP_STARTED"}';
  const stop = '{"type":"RUN_FINISHED","runId":"sample"}';
  const capture = (steps) => [start, ...steps, stop].join('\n') + '\n';
  const long = step.padEnd(16 * 1024, ' ');
  for (const input of [capture(Array(1998).fill(step)), capture([long])]) {
    const result = run(write(input));
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { findings: [], notices: [] });
  }
  for (const input of [capture(Array(1999).fill(step)), capture([long + ' '])]) {
    const result = run(write(input));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_INPUT: expected one bounded local JSONL fixture\n');
  }
});
