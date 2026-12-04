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





const localId = (value) => typeof value === 'string' && /^SPDXRef-[A-Za-z0-9.-]{1,96}$/.test(value);
function id(value) {
  if (!localId(value)) throw new Error();
  return value;
}
function check(input) {
  record(input, ['schemaVersion', 'selectedPackageId', 'packages', 'fileIds', 'directMembers', 'expectedFileIds']);
  if (input.schemaVersion !== 1) throw new Error();
  const selected = id(input.selectedPackageId);
  list(input.packages, 128);
  list(input.fileIds, 512);
  list(input.directMembers, 1024);
  list(input.expectedFileIds, 512);
  const fileIds = new Set();
  for (const value of input.fileIds) {
    if (fileIds.has(id(value))) throw new Error();
    fileIds.add(value);
  }
  const packages = new Map();
  for (const row of input.packages) {
    record(row, ['id'], ['filesAnalyzed']);
    if (packages.has(id(row.id)) || fileIds.has(row.id)
      || (Object.hasOwn(row, 'filesAnalyzed') && typeof row.filesAnalyzed !== 'boolean')) throw new Error();
    packages.set(row.id, row.filesAnalyzed !== false);
  }
  const expected = new Set();
  for (const value of input.expectedFileIds) {
    if (expected.has(id(value))) throw new Error();
    expected.add(value);
  }
  for (const row of input.directMembers) {
    record(row, ['packageId', 'memberId']);
    id(row.packageId);
    id(row.memberId);
  }
  if (!packages.has(selected)) return { status: 'invalid-selected-package', findings: [{ code: 'selected-package-not-found' }] };
  if (!packages.get(selected)) return { status: 'not-analyzed', findings: [] };
  const findings = [];
  const observed = new Set();
  for (const [memberIndex, row] of input.directMembers.entries()) {
    if (row.packageId !== selected) continue;
    if (fileIds.has(row.memberId)) observed.add(row.memberId);
    else if (!packages.has(row.memberId)) findings.push({ code: 'member-reference-not-found', memberIndex });
  }
  for (const [expectedIndex, value] of input.expectedFileIds.entries()) {
    if (!fileIds.has(value)) findings.push({ code: 'expected-file-reference-not-found', expectedIndex });
    else if (!observed.has(value)) findings.push({ code: 'expected-direct-file-missing', expectedIndex });
  }
  return { status: 'compared', observedFileCount: observed.size, expectedFileCount: expected.size, findings };
}
try {
  if (process.argv.length !== 3) throw new Error();
  const result = check(readMetadata(process.argv[2]));
  process.stdout.write(JSON.stringify({ schemaVersion: 1, ...result }) + '\n');
  if (result.findings.length) process.exitCode = 1;
} catch {
  process.stderr.write('invalid-metadata-input\n');
  process.exitCode = 2;
}
