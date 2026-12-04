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



const PROFILE = 'openai-skills-2026-12-04-decimal-mb';
const LIMITS = { fileCount: 500, zipBytes: 50_000_000, fileBytes: 25_000_000 };
function check(input) {
  record(input, ['schemaVersion', 'profile'], ['fileCount', 'zipBytes', 'fileBytes']);
  if (input.schemaVersion !== 1 || input.profile !== PROFILE) throw new Error();
  const findings = [];
  function assess(value, field, index) {
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 0)) throw new Error();
    const maximum = LIMITS[field];
    const status = value === undefined ? 'unrecorded'
      : value > maximum ? 'over-limit' : value === maximum ? 'at-limit' : 'under-limit';
    if (status === 'over-limit' || status === 'unrecorded') {
      findings.push({ code: status, field, ...(index === undefined ? {} : { index }) });
    }
    return status;
  }
  const fileCount = assess(input.fileCount, 'fileCount');
  const zipBytes = assess(input.zipBytes, 'zipBytes');
  let files;
  if (input.fileBytes === undefined) {
    assess(undefined, 'fileBytes');
  } else {
    list(input.fileBytes, 1024);
    files = input.fileBytes.map((value, index) => assess(value === null ? undefined : value, 'fileBytes', index));
    if (input.fileCount !== undefined && files.length !== input.fileCount) {
      findings.push({ code: 'file-count-mismatch', field: 'fileBytes' });
    }
  }
  return { schemaVersion: 1, profile: PROFILE, limits: LIMITS,
    status: { fileCount, zipBytes, fileBytes: files ?? 'unrecorded' }, findings };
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
