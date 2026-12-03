import { readFileSync } from 'node:fs';
import { collectCatalog, PaginationError } from '../dist/index.js';

class InvalidRecording extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function parseRecording(input) {
  if (!Array.isArray(input) || input.length === 0) throw new InvalidRecording('INVALID_FIXTURE');
  return input.map(entry => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new InvalidRecording('INVALID_FIXTURE');
    }
    const { requestCursor, nextCursor, items } = entry;
    if ((requestCursor !== undefined && typeof requestCursor !== 'string') ||
        (nextCursor !== undefined && typeof nextCursor !== 'string') ||
        !Array.isArray(items) || !items.every(item => typeof item === 'string' && item.length > 0)) {
      throw new InvalidRecording('INVALID_FIXTURE');
    }
    return { requestCursor, nextCursor, items };
  });
}

async function main() {
  let pages;
  try {
    const [path] = process.argv.slice(2);
    if (process.argv.length !== 3 || !path) throw new InvalidRecording('INVALID_FIXTURE');
    pages = parseRecording(JSON.parse(readFileSync(path, 'utf8')));
  } catch {
    console.log(JSON.stringify({ code: 'INVALID_FIXTURE' }));
    process.exitCode = 2;
    return;
  }

  let index = 0;
  try {
    const catalog = await collectCatalog(cursor => {
      const page = pages[index++];
      if (!page) return Promise.reject(new InvalidRecording('MISSING_PAGE'));
      if (page.requestCursor !== cursor) return Promise.reject(new InvalidRecording('CURSOR_MISMATCH'));
      return Promise.resolve({ items: page.items, nextCursor: page.nextCursor });
    }, identity => identity);
    if (index !== pages.length) throw new InvalidRecording('TRAILING_PAGES');
    console.log(JSON.stringify({ pages: index, items: catalog.length }));
  } catch (error) {
    const code = error instanceof PaginationError || error instanceof InvalidRecording ? error.code : 'INVALID_FIXTURE';
    console.log(JSON.stringify({ code }));
    process.exitCode = error instanceof PaginationError ? 1 : 2;
  }
}

await main();
