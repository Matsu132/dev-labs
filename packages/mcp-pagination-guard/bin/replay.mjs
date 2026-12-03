import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import { collectCatalog, PaginationError } from '../dist/index.js';

const expectedOutcomes = new Set(['SUCCESS', 'CURSOR_CYCLE', 'DUPLICATE_ID', 'PAGE_LIMIT', 'ITEM_LIMIT']);
const maxFixtureBytes = 1024 * 1024;

function readRecording(path) {
  // Check and read the same open file. Nonblocking open avoids waiting for
  // a writer if a non-file (for example a named pipe) is passed by mistake.
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const file = fstatSync(fd);
    if (!file.isFile() || file.size > maxFixtureBytes) throw new InvalidRecording('INVALID_FIXTURE');
    const bytes = Buffer.alloc(maxFixtureBytes + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset > maxFixtureBytes) throw new InvalidRecording('INVALID_FIXTURE');
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, offset));
  } finally {
    closeSync(fd);
  }
}

class InvalidRecording extends Error {
  constructor(code, pageIndex = null) {
    super(code);
    this.code = code;
    this.pageIndex = pageIndex;
  }
}

function parseRecording(input) {
  if (!Array.isArray(input) || input.length === 0) throw new InvalidRecording('INVALID_FIXTURE');
  return input.map((entry, pageIndex) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new InvalidRecording('INVALID_FIXTURE', pageIndex);
    }
    const { requestCursor, nextCursor, items } = entry;
    if ((requestCursor !== undefined && typeof requestCursor !== 'string') ||
        (nextCursor !== undefined && typeof nextCursor !== 'string') ||
        !Array.isArray(items) || !items.every(item => typeof item === 'string' && item.length > 0)) {
      throw new InvalidRecording('INVALID_FIXTURE', pageIndex);
    }
    return { requestCursor, nextCursor, items };
  });
}

// In assertion mode a guard may stop early. Check the whole recording
// first so a guard rejection cannot conceal invalid cursor sequencing.
function validateRecordingChain(pages) {
  const seen = new Set();
  let cursor;
  for (const [pageIndex, page] of pages.entries()) {
    if (page.requestCursor !== cursor) throw new InvalidRecording('CURSOR_MISMATCH', pageIndex);
    const next = page.nextCursor;
    if (next === undefined || seen.has(next)) {
      if (pageIndex !== pages.length - 1) throw new InvalidRecording('TRAILING_PAGES', pageIndex + 1);
      return;
    }
    seen.add(next);
    cursor = next;
  }
  throw new InvalidRecording('MISSING_PAGE', pages.length);
}

function parseArgs(args) {
  const limits = {};
  let diagnosticsSeen = false;
  let path, expected;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (path !== undefined) throw new InvalidRecording('INVALID_FIXTURE');
    if (arg === '--') {
      path = args[++index];
    } else if (arg === '--diagnostics') {
      if (diagnosticsSeen) throw new InvalidRecording('INVALID_FIXTURE');
      diagnosticsSeen = true;
    } else if (arg === '--expect') {
      const raw = args[++index];
      if (expected !== undefined || !expectedOutcomes.has(raw)) throw new InvalidRecording('INVALID_FIXTURE');
      expected = raw;
    } else if (arg === '--max-pages' || arg === '--max-items') {
      const key = arg === '--max-pages' ? 'maxPages' : 'maxItems';
      const raw = args[++index];
      if (limits[key] !== undefined || !raw || !/^[0-9]+$/.test(raw)) throw new InvalidRecording('INVALID_FIXTURE');
      const value = Number(raw);
      if (!Number.isSafeInteger(value) || value < 1) throw new InvalidRecording('INVALID_FIXTURE');
      limits[key] = value;
    } else if (arg.startsWith('--')) {
      throw new InvalidRecording('INVALID_FIXTURE');
    } else {
      path = arg;
    }
  }
  if (!path) throw new InvalidRecording('INVALID_FIXTURE');
  return { path, limits, expected };
}

async function main() {
  const args = process.argv.slice(2);
  const endOfFlags = args.indexOf('--');
  const diagnostics = (endOfFlags === -1 ? args : args.slice(0, endOfFlags)).includes('--diagnostics');
  const fail = (code, pageIndex) => console.log(JSON.stringify(diagnostics ? { code, pageIndex } : { code }));
  let pages, limits, expected;
  try {
    const parsed = parseArgs(args);
    ({ limits, expected } = parsed);
    pages = parseRecording(JSON.parse(readRecording(parsed.path)));
  } catch (error) {
    fail('INVALID_FIXTURE', error instanceof InvalidRecording ? error.pageIndex : null);
    process.exitCode = 2;
    return;
  }

  let index = 0;
  try {
    if (expected !== undefined) validateRecordingChain(pages);
    const catalog = await collectCatalog(cursor => {
      const pageIndex = index++;
      const page = pages[pageIndex];
      if (!page) return Promise.reject(new InvalidRecording('MISSING_PAGE', pageIndex));
      if (page.requestCursor !== cursor) return Promise.reject(new InvalidRecording('CURSOR_MISMATCH', pageIndex));
      return Promise.resolve({ items: page.items, nextCursor: page.nextCursor });
    }, identity => identity, limits);
    if (index !== pages.length) throw new InvalidRecording('TRAILING_PAGES', index);
    if (expected !== undefined && expected !== 'SUCCESS') {
      fail('UNEXPECTED_OUTCOME', null);
      process.exitCode = 1;
      return;
    }
    console.log(JSON.stringify({ pages: index, items: catalog.length }));
  } catch (error) {
    if (error instanceof PaginationError) {
      // The collector validates the last fetched page before it requests another.
      const pageIndex = error.code === 'PAGE_LIMIT' ? index : index - 1;
      if (expected === error.code) {
        fail(error.code, pageIndex);
        process.exitCode = 0;
        return;
      }
      fail(expected === undefined ? error.code : 'UNEXPECTED_OUTCOME', pageIndex);
    } else if (error instanceof InvalidRecording) {
      fail(error.code, error.pageIndex);
    } else {
      fail('INVALID_FIXTURE', null);
    }
    process.exitCode = error instanceof PaginationError ? 1 : 2;
  }
}

await main();
