import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/replay.mjs', import.meta.url));

function expectReplay(recording, status, report) {
  const directory = mkdtempSync(join(tmpdir(), 'pagination-replay-'));
  try {
    const path = join(directory, 'private-file-name.json');
    writeFileSync(path, JSON.stringify(recording));
    const result = spawnSync(process.execPath, [cli, path], { encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(JSON.parse(result.stdout), report);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('replays two pages and treats an empty cursor as present', () => {
  expectReplay([{ items: ['first-name'], nextCursor: '' }, { requestCursor: '', items: ['second-name'] }],
    0, { pages: 2, items: 2 });
});

test('rejects a previously observed continuation without printing it', () => {
  expectReplay([{ items: ['first'], nextCursor: 'opaque-private' },
    { requestCursor: 'opaque-private', items: [], nextCursor: 'opaque-private' }],
    1, { code: 'CURSOR_CYCLE' });
});

test('rejects duplicate identities without printing them', () => {
  expectReplay([{ items: ['private-identity'], nextCursor: 'x' },
    { requestCursor: 'x', items: ['private-identity'] }], 1, { code: 'DUPLICATE_ID' });
});

test('rejects incomplete recordings', () => {
  expectReplay([{ items: [], nextCursor: 'x' }], 2, { code: 'MISSING_PAGE' });
});

test('rejects mismatched and unexpected request cursors', () => {
  expectReplay([{ items: [], nextCursor: '' }, { items: [] }], 2, { code: 'CURSOR_MISMATCH' });
  expectReplay([{ requestCursor: '', items: [] }], 2, { code: 'CURSOR_MISMATCH' });
});

test('rejects trailing pages, malformed fields and an empty recording', () => {
  expectReplay([{ items: [] }, { items: [] }], 2, { code: 'TRAILING_PAGES' });
  expectReplay([{ items: [], nextCursor: null }], 2, { code: 'INVALID_FIXTURE' });
  expectReplay([{ items: [{}] }], 2, { code: 'INVALID_FIXTURE' });
  expectReplay([], 2, { code: 'INVALID_FIXTURE' });
});

test('rejects a missing argument without leaking paths', () => {
  const result = spawnSync(process.execPath, [cli], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), { code: 'INVALID_FIXTURE' });
});
