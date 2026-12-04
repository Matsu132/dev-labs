#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_POINTS = 256;
const MAX_BOUNDS = 256;
const MAX_UINT64 = (1n << 64n) - 1n;

function asCount(value) {
  let exact;
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    exact = BigInt(value);
  } else if (typeof value === 'string' && /^(?:0|[1-9][0-9]{0,19})$/u.test(value)) {
    exact = BigInt(value);
  }
  return exact !== undefined && exact <= MAX_UINT64 ? exact : undefined;
}

async function read(path) {
  let file;
  try {
    file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await file.stat()).isFile()) return { failure: 'INPUT_UNREADABLE' };
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) return { failure: 'INPUT_TOO_LARGE' };
    try {
      return { value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))) };
    } catch {
      return { failure: 'INVALID_JSON' };
    }
  } catch {
    return { failure: 'INPUT_UNREADABLE' };
  } finally {
    await file?.close();
  }
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function inspect(input) {
  if (!record(input) || !Array.isArray(input.points) || input.points.length > MAX_POINTS) {
    return { invalid: 'INVALID_FIXTURE' };
  }
  const findings = [];
  let explicit = 0;
  let countOnly = 0;
  for (const [point, item] of input.points.entries()) {
    const error = (code, itemIndex) => findings.push({
      code, point: point + 1, ...(itemIndex === undefined ? {} : { item: itemIndex + 1 }),
    });
    if (!record(item)) {
      error('INVALID_POINT');
      continue;
    }
    const count = asCount(item.count);
    if (count === undefined) error('INVALID_COUNT');
    if (Object.hasOwn(item, 'sum')) {
      if (!Number.isFinite(item.sum)) error('INVALID_SUM');
      else if (count === 0n && item.sum !== 0) error('NONZERO_SUM_WITH_ZERO_COUNT');
    }
    const bounds = Object.hasOwn(item, 'explicitBounds') ? item.explicitBounds : [];
    const buckets = Object.hasOwn(item, 'bucketCounts') ? item.bucketCounts : [];
    const validBounds = Array.isArray(bounds) && bounds.length <= MAX_BOUNDS;
    const validBuckets = Array.isArray(buckets) && buckets.length <= MAX_BOUNDS + 1;
    if (!validBounds) error('INVALID_BOUNDS_ARRAY');
    if (!validBuckets) error('INVALID_BUCKETS_ARRAY');
    if (!validBounds || !validBuckets) continue;
    if (!bounds.length && !buckets.length) {
      countOnly += 1;
      continue;
    }
    explicit += 1;
    if (buckets.length !== bounds.length + 1) error('BUCKET_LENGTH_MISMATCH');
    for (const [i, bound] of bounds.entries()) {
      if (!Number.isFinite(bound)) error('INVALID_BOUND', i);
      else if (i > 0 && Number.isFinite(bounds[i - 1]) && bound <= bounds[i - 1]) {
        error('BOUNDS_NOT_ASCENDING', i);
      }
    }
    let total = 0n;
    let exactBuckets = true;
    for (const [i, raw] of buckets.entries()) {
      const n = asCount(raw);
      if (n === undefined) {
        error('INVALID_BUCKET_COUNT', i);
        exactBuckets = false;
      } else total += n;
    }
    if (buckets.length === bounds.length + 1 && count !== undefined && exactBuckets && total !== count) {
      error('BUCKET_TOTAL_MISMATCH');
    }
  }
  return { points: input.points.length, explicit, countOnly, findings };
}

function emit(data, status) {
  console.log(JSON.stringify(data, null, 2));
  process.exitCode = status;
}

const args = process.argv.slice(2);
if (args.length !== 1) emit({ findings: [{ code: 'INVALID_USAGE' }] }, 2);
else {
  try {
    const parsed = await read(args[0]);
    const result = parsed.failure ? { invalid: parsed.failure } : inspect(parsed.value);
    if (result.invalid) emit({ findings: [{ code: result.invalid }] }, 2);
    else emit(result, result.findings.length ? 1 : 0);
  } catch {
    emit({ findings: [{ code: 'INPUT_UNREADABLE' }] }, 2);
  }
}
