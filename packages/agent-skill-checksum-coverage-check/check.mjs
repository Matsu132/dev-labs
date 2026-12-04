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






const basename = (value) => typeof value === 'string' && !/[\r\n\u2028\u2029]/u.test(value) &&
  /^[A-Za-z0-9_][A-Za-z0-9._ -]{0,126}[A-Za-z0-9_.-]$|^[A-Za-z0-9_]$/.test(value);
const linePattern = /^([a-fA-F0-9]{64}) [ *]([^\r\n]+)$/;
function check(input) {
  record(input, ['schemaVersion', 'assets', 'checksumLines']);
  if (input.schemaVersion !== 1) throw new Error();
  list(input.assets, 512);
  list(input.checksumLines, 1024);
  const assets = new Map();
  for (const [assetIndex, row] of input.assets.entries()) {
    record(row, ['name', 'inScope']);
    if (!basename(row.name) || typeof row.inScope !== 'boolean' || assets.has(row.name)) throw new Error();
    assets.set(row.name, { assetIndex, inScope: row.inScope });
  }
  const seen = new Map();
  const findings = [];
  const lines = input.checksumLines.map((line, lineIndex) => {
    if (typeof line !== 'string' || line.length > 512) throw new Error();
    if (!/[\r\n]/u.test(line) && /^(?:\\|SHA256 \()/i.test(line)) return 'out-of-scope';
    // JSON array items represent a single physical record and omit the line terminator.
    const match = linePattern.exec(line);
    if (!match || match[0] !== line) {
      findings.push({ code: 'malformed-checksum-record', lineIndex });
      return 'malformed';
    }
    const name = match[2];
    if (!basename(name)) return 'out-of-scope';
    const asset = assets.get(name);
    if (asset && !asset.inScope) return 'out-of-scope';
    if (seen.has(name)) {
      findings.push({ code: 'duplicate-checksum-record', lineIndex, firstLineIndex: seen.get(name) });
      return 'duplicate';
    }
    seen.set(name, lineIndex);
    if (!asset) {
      findings.push({ code: 'extra-checksum-record', lineIndex });
      return 'extra';
    }
    return 'covered';
  });
  for (const [name, { assetIndex, inScope }] of assets) {
    if (inScope && !seen.has(name)) findings.push({ code: 'missing-checksum-record', assetIndex });
  }
  const statuses = Array.from(assets, ([name, asset]) => !asset.inScope ? 'out-of-scope' : seen.has(name) ? 'covered' : 'missing');
  return { schemaVersion: 1, statuses, lines, findings };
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
