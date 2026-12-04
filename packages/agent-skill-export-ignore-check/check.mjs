import { constants, openSync, fstatSync, readSync, closeSync } from 'node:fs';

const LIMIT = 128 * 1024;
function readMetadata(path) {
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
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, total)));
  } finally {
    closeSync(fd);
  }
}
function record(input, required, optional = []) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || required.some((key) => !Object.hasOwn(input, key))
    || Object.keys(input).some((key) => !required.includes(key) && !optional.includes(key))) throw new Error();
}
function list(input, max) {
  if (!Array.isArray(input) || input.length > max) throw new Error();
}




const STATES = new Set(['set', 'unset', 'unspecified']);
function literal(path) {
  if (typeof path !== 'string' || path.length > 384 || !path.isWellFormed()
    || /[\u0000-\u001f\u007f\\:]/u.test(path)) throw new Error();
  const parts = path.split('/');
  if (parts.length > 24 || parts.some((part) => part === '' || part === '.' || part === '..')) throw new Error();
  return path;
}
function check(input) {
  record(input, ['schemaVersion', 'requiredPaths', 'evaluations']);
  if (input.schemaVersion !== 1) throw new Error();
  list(input.requiredPaths, 512);
  list(input.evaluations, 1024);
  const evaluated = new Map();
  for (const row of input.evaluations) {
    record(row, ['path', 'state']);
    const path = literal(row.path);
    if (!STATES.has(row.state) || evaluated.has(path)) throw new Error();
    evaluated.set(path, row.state);
  }
  const seen = new Set();
  const findings = [];
  const statuses = input.requiredPaths.map((path, requiredIndex) => {
    literal(path);
    if (seen.has(path)) throw new Error();
    seen.add(path);
    const state = evaluated.get(path) ?? 'unrecorded';
    if (state === 'set') findings.push({ code: 'required-path-export-ignore-set', requiredIndex });
    if (state === 'unrecorded') findings.push({ code: 'required-path-evaluation-unrecorded', requiredIndex });
    return state;
  });
  return { schemaVersion: 1, statuses, findings };
}
try {
  if (process.argv.length !== 3) throw new Error();
  const result = check(readMetadata(process.argv[2]));
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.findings.length) process.exitCode = 1;
} catch {
  process.stderr.write('invalid-metadata-input\n');
  process.exitCode = 2;
}
