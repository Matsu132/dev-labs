import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/replay.mjs', import.meta.url));

function expectReplay(recording, status, report, flags = []) {
  const directory = mkdtempSync(join(tmpdir(), 'pagination-replay-'));
  try {
    const path = join(directory, 'private-file-name.json');
    writeFileSync(path, JSON.stringify(recording));
    const result = spawnSync(process.execPath, [cli, ...flags, path], { encoding: 'utf8' });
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

test('diagnostics locate cursor mismatch, missing pages and the first trailing page', () => {
  const flags = ['--diagnostics'];
  expectReplay([{ items: [], nextCursor: 'private' }, { requestCursor: 'other-private', items: [] }],
    2, { code: 'CURSOR_MISMATCH', pageIndex: 1 }, flags);
  expectReplay([{ items: [], nextCursor: 'private' }], 2, { code: 'MISSING_PAGE', pageIndex: 1 }, flags);
  expectReplay([{ items: [] }, { items: [] }, { items: [] }],
    2, { code: 'TRAILING_PAGES', pageIndex: 1 }, flags);
});

test('diagnostics locate the repeated identity, cursor cycle or malformed entry', () => {
  const flags = ['--diagnostics'];
  expectReplay([{ items: ['private-id'], nextCursor: 'private' }, { requestCursor: 'private', items: ['private-id'] }],
    1, { code: 'DUPLICATE_ID', pageIndex: 1 }, flags);
  expectReplay([{ items: ['private-id', 'private-id'] }], 1, { code: 'DUPLICATE_ID', pageIndex: 0 }, flags);
  expectReplay([{ items: [], nextCursor: 'private' }, { requestCursor: 'private', nextCursor: 'private', items: [] }],
    1, { code: 'CURSOR_CYCLE', pageIndex: 1 }, flags);
  expectReplay([{ items: [], nextCursor: 'private' }, { requestCursor: 'private', items: [42] }],
    2, { code: 'INVALID_FIXTURE', pageIndex: 1 }, flags);
});

test('diagnostics leave success intact and use null for input-level failures', () => {
  const flags = ['--diagnostics'];
  expectReplay([{ items: ['private-id'] }], 0, { pages: 1, items: 1 }, flags);
  expectReplay([], 2, { code: 'INVALID_FIXTURE', pageIndex: null }, flags);
  expectReplay({ items: [] }, 2, { code: 'INVALID_FIXTURE', pageIndex: null }, flags);
  const result = spawnSync(process.execPath, [cli, ...flags], { encoding: 'utf8' });
  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(JSON.parse(result.stdout), { code: 'INVALID_FIXTURE', pageIndex: null });
});

test('diagnostics locate the item and page limits without printing values', () => {
  const flags = ['--diagnostics'];
  expectReplay([{ items: Array.from({ length: 10001 }, (_, i) => 'private-' + i) }],
    1, { code: 'ITEM_LIMIT', pageIndex: 0 }, flags);
  const pages = Array.from({ length: 100 }, (_, i) => ({
    requestCursor: i ? 'private-' + (i - 1) : undefined,
    nextCursor: 'private-' + i,
    items: [],
  }));
  expectReplay(pages, 1, { code: 'PAGE_LIMIT', pageIndex: 100 }, flags);
});

test('diagnostics redact file paths and JSON parse details', () => {
  const directory = mkdtempSync(join(tmpdir(), 'pagination-replay-'));
  try {
    const path = join(directory, 'private-file-name.json');
    for (const contents of [undefined, '{"private-cursor":']) {
      if (contents !== undefined) writeFileSync(path, contents);
      const result = spawnSync(process.execPath, [cli, '--diagnostics', path], { encoding: 'utf8' });
      assert.equal(result.status, 2, result.stderr);
      assert.equal(result.stderr, '');
      assert.deepEqual(JSON.parse(result.stdout), { code: 'INVALID_FIXTURE', pageIndex: null });
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('custom page and item limits allow exact boundaries', () => {
  const recording = [
    { items: ['private-first'], nextCursor: 'private-cursor' },
    { requestCursor: 'private-cursor', items: ['private-second'] },
  ];
  expectReplay(recording, 0, { pages: 2, items: 2 }, ['--max-pages', '2', '--max-items', '2']);
  expectReplay(recording, 0, { pages: 2, items: 2 }, ['--max-items', '9007199254740991', '--']);
});

test('one page or item beyond a custom limit keeps the report redacted', () => {
  const recording = [
    { items: ['private-first'], nextCursor: 'private-cursor' },
    { requestCursor: 'private-cursor', items: ['private-second'] },
  ];
  expectReplay(recording, 1, { code: 'PAGE_LIMIT' }, ['--max-pages', '1']);
  expectReplay(recording, 1, { code: 'ITEM_LIMIT' }, ['--max-items', '1']);
  expectReplay(recording, 1, { code: 'PAGE_LIMIT', pageIndex: 1 }, ['--max-pages', '1', '--diagnostics']);
  expectReplay(recording, 1, { code: 'ITEM_LIMIT', pageIndex: 1 }, ['--diagnostics', '--max-items', '1']);
});

test('custom limit flags reject duplicate or invalid values before replay', () => {
  const recording = [{ items: [] }];
  for (const value of ['0', '-1', '1.5', '1e2', '0x10', ' ', 'Infinity', '9007199254740992', '']) {
    expectReplay(recording, 2, { code: 'INVALID_FIXTURE' }, ['--max-pages', value]);
  }
  expectReplay(recording, 2, { code: 'INVALID_FIXTURE' }, ['--max-pages']);
  expectReplay(recording, 2, { code: 'INVALID_FIXTURE' }, ['--max-pages', '1', '--max-pages', '2']);
  expectReplay(recording, 2, { code: 'INVALID_FIXTURE', pageIndex: null },
    ['--max-items', '1', '--diagnostics', '--max-items', '2']);
});
