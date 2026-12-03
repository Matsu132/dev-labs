import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import { compareFixtures } from '../dist/compare-fixtures.js';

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
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)));
  } finally {
    closeSync(fd);
  }
}

try {
  const [baselinePath, proposedPath, extra] = process.argv.slice(2);
  if (!baselinePath || !proposedPath || extra !== undefined) throw new Error();
  const { exit, report } = compareFixtures(readFixture(baselinePath), readFixture(proposedPath));
  console.log(JSON.stringify(report));
  process.exitCode = exit;
} catch {
  console.log(JSON.stringify({ code: 'INVALID_FIXTURE' }));
  process.exitCode = 2;
}
