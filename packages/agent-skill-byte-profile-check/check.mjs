import { isUtf8 } from 'node:buffer';
import { constants, openSync, fstatSync, readSync, closeSync } from 'node:fs';

const LIMIT = 128 * 1024;
function readBytes(path) {
  if (!path || path === '-' || path.startsWith('--')) throw new Error();
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > LIMIT) throw new Error();
    const buffer = Buffer.alloc(LIMIT + 1);
    let total = 0;
    while (total < buffer.length) {
      const size = readSync(fd, buffer, total, buffer.length - total, null);
      if (!size) break;
      total += size;
    }
    if (total > LIMIT) throw new Error();
    return buffer.subarray(0, total);
  } finally {
    closeSync(fd);
  }
}

function inspect(bytes) {
  const utf8 = isUtf8(bytes);
  const utf8Bom = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const counts = { lf: 0, crlf: 0, cr: 0 };
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0x0d && bytes[i + 1] === 0x0a) {
      counts.crlf++;
      i++;
    } else if (bytes[i] === 0x0d) counts.cr++;
    else if (bytes[i] === 0x0a) counts.lf++;
  }
  const kinds = Object.keys(counts).filter((key) => counts[key] > 0);
  const newline = kinds.length === 0 ? 'none' : kinds.length === 1 ? kinds[0] : 'mixed';
  const findings = [];
  if (!utf8) findings.push('invalid-utf8');
  if (newline === 'mixed') findings.push('mixed-newlines');
  if (counts.cr > 0) findings.push('lone-cr');
  return { schemaVersion: 1, bytes: bytes.length, utf8, utf8Bom, newline, counts, findings };
}

try {
  if (process.argv.length !== 3) throw new Error();
  const result = inspect(readBytes(process.argv[2]));
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.findings.length) process.exitCode = 1;
} catch {
  process.stderr.write('invalid-file-input\n');
  process.exitCode = 2;
}
