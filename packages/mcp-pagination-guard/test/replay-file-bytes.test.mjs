import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/replay.mjs', import.meta.url));
const limit = 1024 * 1024;

function expectReplayFile(path, status, report, ...flags) {
  const result = spawnSync(process.execPath, [cli, ...flags, path], { encoding: 'utf8' });
  assert.equal(result.status, status);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, JSON.stringify(report) + '\n');
}

function withRecording(bytes, run) {
  const directory = mkdtempSync(join(tmpdir(), 'replay-bytes-'));
  try {
    const path = join(directory, 'private-recording.json');
    writeFileSync(path, bytes);
    run(path);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('accepts an ordinary compact fixture', () => {
  withRecording('[{"items":["search"]}]', path => expectReplayFile(path, 0, { pages: 1, items: 1 }));
});

test('applies the ceiling to bytes, allowing exact size and rejecting one extra byte', () => {
  const fixture = '[{"items":["検索"]}]';
  const padding = limit - Buffer.byteLength(fixture);
  withRecording(fixture + ' '.repeat(padding), path => expectReplayFile(path, 0, { pages: 1, items: 1 }));
  withRecording(fixture + ' '.repeat(padding + 1), path => {
    expectReplayFile(path, 2, { code: 'INVALID_FIXTURE' });
    expectReplayFile(path, 2, { code: 'INVALID_FIXTURE', pageIndex: null }, '--diagnostics');
  });
});

test('rejects malformed UTF-8 without silently replacing bytes', () => {
  const fixture = Buffer.concat([Buffer.from('[{"items":["'), Buffer.from([0xff]), Buffer.from('"]}]')]);
  withRecording(fixture, path => expectReplayFile(path, 2, { code: 'INVALID_FIXTURE', pageIndex: null }, '--diagnostics'));
});

test('rejects a local directory rather than treating it as a fixture', () => {
  expectReplayFile(tmpdir(), 2, { code: 'INVALID_FIXTURE' });
});
