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


const measureFields = ['utf8Bytes', 'lines'];
function number(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error();
}
function check(input) {
  record(input, ['schemaVersion', 'body', 'references']);
  if (input.schemaVersion !== 1) throw new Error();
  list(input.references, 256);
  const findings = [];
  function one(value, location) {
    record(value, ['budget'], ['measurement']);
    record(value.budget, measureFields);
    if (Object.hasOwn(value, 'measurement')) record(value.measurement, [], measureFields);
    const result = {};
    for (const field of measureFields) {
      const budget = value.budget[field];
      number(budget);
      const measured = value.measurement && Object.hasOwn(value.measurement, field)
        ? value.measurement[field] : undefined;
      if (measured !== undefined) number(measured);
      const status = measured === undefined ? 'unrecorded' : measured > budget ? 'over' : measured === budget ? 'at' : 'under';
      result[field] = { budget, ...(measured === undefined ? {} : { measured }), status };
      if (status === 'over' || status === 'unrecorded') {
        findings.push({ ...location, field, code: status === 'over' ? 'over-budget' : 'measurement-unrecorded' });
      }
    }
    return result;
  }
  const body = one(input.body, { section: 'body' });
  const references = input.references.map((ref, index) => one(ref, { section: 'reference', referenceIndex: index }));
  return { schemaVersion: 1, body, references, findings };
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
