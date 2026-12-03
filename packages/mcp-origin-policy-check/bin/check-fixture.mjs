import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import { runFixture } from '../dist/fixture.js';

const maxBytes = 64 * 1024;
function readFixture(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const file = fstatSync(fd);
    if (!file.isFile() || file.size > maxBytes) throw new Error();
    const bytes = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset > maxBytes) throw new Error();
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset));
  } finally {
    closeSync(fd);
  }
}

try {
  const args = process.argv.slice(2);
  const lintDuplicates = args[0] === '--lint-duplicates';
  const [path, extra] = lintDuplicates ? args.slice(1) : args;
  if (!path || extra !== undefined || (lintDuplicates && path === '--lint-duplicates')) throw new Error();
  const { exit, report } = runFixture(JSON.parse(readFixture(path)), { lintDuplicates });
  console.log(JSON.stringify(report));
  process.exitCode = exit;
} catch {
  console.log(JSON.stringify({ code: 'INVALID_FIXTURE' }));
  process.exitCode = 2;
}
