import {constants, closeSync, fstatSync, openSync, readSync} from 'node:fs';
import {inspect} from './checks.mjs';

function readSnapshot(path) {
  const limit = 128 * 1024;
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > limit) throw new Error();
    const bytes = Buffer.alloc(limit + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const n = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (n === 0) break;
      offset += n;
    }
    if (offset > limit) throw new Error();
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, offset)));
  } finally {
    closeSync(fd);
  }
}

function run(args) {
  if (args.length !== 2 || !['mcp-tools', 'skill-metadata', 'vscode-contributions'].includes(args[0])) {
    return {status: 2, code: 'INVALID_ARGUMENTS'};
  }
  let saved;
  try {
    saved = readSnapshot(args[1]);
  } catch {
    return {status: 2, code: 'INVALID_SNAPSHOT'};
  }
  return inspect(args[0], saved);
}

const {status, ...result} = run(process.argv.slice(2));
console.log(JSON.stringify(result));
process.exitCode = status;
