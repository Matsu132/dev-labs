import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from 'node:fs';
import { checkNameMarker } from './src/index.mjs';

const maxBytes = 128 * 1024;

function readText(file) {
  if (!lstatSync(file).isFile()) throw Error();
  const fd = openSync(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const status = fstatSync(fd);
    if (!status.isFile() || status.size > maxBytes) throw Error();
    const buffer = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const count = readSync(fd, buffer, offset, buffer.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset > maxBytes) throw Error();
    return new TextDecoder('utf-8', {fatal: true}).decode(buffer.subarray(0, offset));
  } finally {
    closeSync(fd);
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 3) throw Error();
  const [kind, manifest, metadata] = args;
  const result = ['npm', 'pypi', 'oci'].includes(kind)
    ? checkNameMarker(kind, readText(manifest), readText(metadata))
    : checkNameMarker(kind);
  console.log(JSON.stringify(result));
  process.exitCode = result.code ? 2 : result.findings.length ? 1 : 0;
} catch {
  console.log(JSON.stringify({code: 'INVALID_INPUT'}));
  process.exitCode = 2;
}
