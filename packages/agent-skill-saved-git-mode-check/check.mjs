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



const MODES = new Set(['100644', '100755', '120000', '160000', '040000', '40000']);
const LAUNCH_MODES = new Set(['direct', 'interpreter', 'not-launched']);
function check(input) {
  record(input, ['schemaVersion', 'entries']);
  if (input.schemaVersion !== 1) throw new Error();
  list(input.entries, 512);
  const findings = [];
  const statuses = input.entries.map((entry, entryIndex) => {
    record(entry, ['launchMode'], ['gitMode']);
    if (!LAUNCH_MODES.has(entry.launchMode)) throw new Error();
    if (Object.hasOwn(entry, 'gitMode') && !MODES.has(entry.gitMode)) throw new Error();
    if (entry.launchMode === 'not-launched') return 'out-of-scope';
    const mode = entry.gitMode;
    if (mode === undefined) {
      findings.push({ code: 'mode-unrecorded', entryIndex });
      return 'unrecorded';
    }
    if (mode !== '100644' && mode !== '100755') return 'out-of-scope';
    if (entry.launchMode === 'interpreter') return 'executable-mode-not-required';
    if (mode === '100755') return 'required-mode-present';
    findings.push({ code: 'required-mode-missing', entryIndex });
    return 'required-mode-missing';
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
