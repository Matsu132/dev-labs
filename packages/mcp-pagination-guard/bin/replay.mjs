import { readFileSync } from 'node:fs';
import { collectCatalog, PaginationError } from '../dist/index.js';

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

async function main() {
  const args = process.argv.slice(2);
  const diagnostics = args[0] === '--diagnostics';
  const recordingArgs = diagnostics ? args.slice(1) : args;
  const fail = (code, pageIndex) => console.log(JSON.stringify(diagnostics ? { code, pageIndex } : { code }));
  let pages;
  try {
    const [path] = recordingArgs;
    if (recordingArgs.length !== 1 || !path) throw new InvalidRecording('INVALID_FIXTURE');
    pages = parseRecording(JSON.parse(readFileSync(path, 'utf8')));
  } catch (error) {
    fail('INVALID_FIXTURE', error instanceof InvalidRecording ? error.pageIndex : null);
    process.exitCode = 2;
    return;
  }

  let index = 0;
  try {
    const catalog = await collectCatalog(cursor => {
      const pageIndex = index++;
      const page = pages[pageIndex];
      if (!page) return Promise.reject(new InvalidRecording('MISSING_PAGE', pageIndex));
      if (page.requestCursor !== cursor) return Promise.reject(new InvalidRecording('CURSOR_MISMATCH', pageIndex));
      return Promise.resolve({ items: page.items, nextCursor: page.nextCursor });
    }, identity => identity);
    if (index !== pages.length) throw new InvalidRecording('TRAILING_PAGES', index);
    console.log(JSON.stringify({ pages: index, items: catalog.length }));
  } catch (error) {
    if (error instanceof PaginationError) {
      // The collector validates the last fetched page before it requests another.
      fail(error.code, error.code === 'PAGE_LIMIT' ? index : index - 1);
    } else if (error instanceof InvalidRecording) {
      fail(error.code, error.pageIndex);
    } else {
      fail('INVALID_FIXTURE', null);
    }
    process.exitCode = error instanceof PaginationError ? 1 : 2;
  }
}

await main();
