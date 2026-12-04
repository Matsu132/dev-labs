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







const SIGNED_MIN = -2_147_483_648;
const SIGNED_MAX = 2_147_483_647;
const UINT64_MAX = (1n << 64n) - 1n;
function signed32(value) {
  if (!Number.isInteger(value) || value < SIGNED_MIN || value > SIGNED_MAX) throw new Error();
}
function uint64(value) {
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error();
  } else if (typeof value !== 'string' || !/^(?:0|[1-9][0-9]{0,19})(?![\s\S])/.test(value)) throw new Error();
  const result = BigInt(value);
  if (result > UINT64_MAX) throw new Error();
  return result;
}
function check(input) {
  record(input, ['schemaVersion', 'points']);
  if (input.schemaVersion !== 1) throw new Error();
  list(input.points, 128);
  const findings = [];
  const points = input.points.map((point, pointIndex) => {
    record(point, ['scale', 'count', 'zeroCount'], ['positive', 'negative']);
    signed32(point.scale);
    const count = uint64(point.count);
    const zeroCount = uint64(point.zeroCount);
    let sum = zeroCount;
    const findingsBeforePoint = findings.length;
    const totals = { positive: 0n, negative: 0n };
    for (const side of ['positive', 'negative']) {
      if (!Object.hasOwn(point, side)) continue;
      const bucket = point[side];
      record(bucket, ['offset', 'bucketCounts']);
      signed32(bucket.offset);
      list(bucket.bucketCounts, 512);
      if (bucket.bucketCounts.length > 0 && bucket.offset + bucket.bucketCounts.length - 1 > SIGNED_MAX) {
        findings.push({ code: 'bucket-index-outside-profile', pointIndex, side });
      }
      for (const item of bucket.bucketCounts) totals[side] += uint64(item);
      sum += totals[side];
    }
    if (sum !== count) findings.push({ code: 'count-mismatch', pointIndex });
    const population = [totals.positive > 0n ? 'positive' : null, totals.negative > 0n ? 'negative' : null,
      zeroCount > 0n ? 'zero' : null].filter(Boolean);
    return { population: findings.length !== findingsBeforePoint ? 'indeterminate'
      : population.length === 0 ? 'empty' : population.length === 1 ? population[0] + '-only' : 'mixed' };
  });
  return { schemaVersion: 1, points, findings };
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
