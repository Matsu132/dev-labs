import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('../bin/replay.mjs', import.meta.url));
const complete = [{ items: ['first'], nextCursor: '' }, { requestCursor: '', items: ['last'] }];
const duplicate = [{ items: ['first'], nextCursor: '' }, { requestCursor: '', items: ['first'] }];

function replay(input, flags, status, report) {
  const directory = mkdtempSync(join(tmpdir(), 'replay-expect-'));
  try {
    const path = join(directory, 'private-fixture.json');
    writeFileSync(path, typeof input === 'string' ? input : JSON.stringify(input));
    const result = spawnSync(process.execPath, [cli, ...flags, path], { encoding: 'utf8' });
    assert.equal(result.status, status);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout, JSON.stringify(report) + '\n');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('matches a complete recording and each supported guard result', () => {
  replay(complete, ['--expect', 'SUCCESS'], 0, { pages: 2, items: 2 });
  replay(duplicate, ['--expect', 'DUPLICATE_ID', '--diagnostics'], 0,
    { code: 'DUPLICATE_ID', pageIndex: 1 });
  replay([{ items: [], nextCursor: '' }, { requestCursor: '', items: [], nextCursor: '' }],
    ['--expect', 'CURSOR_CYCLE'], 0, { code: 'CURSOR_CYCLE' });
  replay(complete, ['--expect', 'PAGE_LIMIT', '--max-pages', '1'], 0, { code: 'PAGE_LIMIT' });
  replay(complete, ['--expect', 'ITEM_LIMIT', '--max-items', '1'], 0, { code: 'ITEM_LIMIT' });
});

test('reports a stable mismatch result for success or another guard', () => {
  replay(complete, ['--expect', 'DUPLICATE_ID', '--diagnostics'], 1,
    { code: 'UNEXPECTED_OUTCOME', pageIndex: null });
  replay(duplicate, ['--expect', 'SUCCESS'], 1, { code: 'UNEXPECTED_OUTCOME' });
  replay(duplicate, ['--expect', 'CURSOR_CYCLE', '--diagnostics'], 1,
    { code: 'UNEXPECTED_OUTCOME', pageIndex: 1 });
});

test('a guard rejection never masks an invalid fixture in assertion mode', () => {
  const flags = ['--expect', 'DUPLICATE_ID', '--diagnostics'];
  replay('{', flags, 2, { code: 'INVALID_FIXTURE', pageIndex: null });
  replay([{ items: ['same', 'same'], nextCursor: 'later' }], flags, 2,
    { code: 'MISSING_PAGE', pageIndex: 1 });
  replay([{ items: ['same', 'same'], nextCursor: 'later' }, { requestCursor: 'different', items: [] }],
    flags, 2, { code: 'CURSOR_MISMATCH', pageIndex: 1 });
  replay([...duplicate, { items: [] }], flags, 2, { code: 'TRAILING_PAGES', pageIndex: 2 });
  replay([{ items: ['same', 'same'] }, { items: [null] }], flags, 2,
    { code: 'INVALID_FIXTURE', pageIndex: 1 });
});

test('cannot assert malformed input and cannot repeat the flag', () => {
  replay(complete, ['--expect', 'INVALID_FIXTURE'], 2, { code: 'INVALID_FIXTURE' });
  replay(complete, ['--expect', 'SUCCESS', '--expect', 'SUCCESS'], 2, { code: 'INVALID_FIXTURE' });
});
