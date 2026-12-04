#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_POINTS = 4096;
const MAX_ATTRIBUTES = 32;
const OVERFLOW = 'otel.metric.overflow';
const MIN_I64 = -(1n << 63n);
const MAX_I64 = (1n << 63n) - 1n;
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);

async function read(path) {
  let fd;
  try {
    fd = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await fd.stat()).isFile()) return { invalid: 'INPUT_UNREADABLE' };
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await fd.read(buffer, length, buffer.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) return { invalid: 'INPUT_TOO_LARGE' };
    try {
      return { value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))) };
    } catch {
      return { invalid: 'INVALID_JSON' };
    }
  } catch {
    return { invalid: 'INPUT_UNREADABLE' };
  } finally {
    await fd?.close();
  }
}

function normalise(attribute) {
  const { type, value } = attribute;
  if (type === 'bool' && typeof value === 'boolean') return value;
  if (type === 'string' && typeof value === 'string' && value.length <= 512) return value;
  if (type === 'double' && Number.isFinite(value)) return value;
  if (type === 'int') {
    let n;
    if (Number.isSafeInteger(value)) n = BigInt(value);
    else if (typeof value === 'string' && /^(?:0|-?[1-9][0-9]{0,18})$/u.test(value)) n = BigInt(value);
    if (n !== undefined && n >= MIN_I64 && n <= MAX_I64) return n.toString();
  }
  return undefined;
}

function inspect(input) {
  if (!object(input) || !Number.isSafeInteger(input.limit) || input.limit < 1 ||
      input.limit > 1000000 || !Array.isArray(input.points) || input.points.length > MAX_POINTS) {
    return { invalid: 'INVALID_FIXTURE' };
  }
  const findings = [];
  const sets = new Map();
  let overflow = null;
  let invalidPoints = 0;
  for (const [index, record] of input.points.entries()) {
    const point = index + 1;
    const add = (code, attribute) => findings.push({ code, point, ...(attribute === undefined ? {} : { attribute }) });
    if (!object(record) || !Array.isArray(record.attributes) || record.attributes.length > MAX_ATTRIBUTES) {
      add('INVALID_POINT');
      invalidPoints++;
      continue;
    }
    const marker = record.attributes.find(v => object(v) && v.key === OVERFLOW);
    if (marker) {
      if (record.attributes.length !== 1 || marker.type !== 'bool' || marker.value !== true) {
        add('INVALID_OVERFLOW_MARKER');
        invalidPoints++;
      } else if (overflow !== null) {
        findings.push({ code: 'DUPLICATE_OVERFLOW_POINT', point, firstPoint: overflow });
      } else overflow = point;
      continue;
    }

    const attributes = new Map();
    let invalid = false;
    for (const [attrIndex, attribute] of record.attributes.entries()) {
      const pos = attrIndex + 1;
      if (!object(attribute) || typeof attribute.key !== 'string' || attribute.key.length < 1 ||
          attribute.key.length > 128 || /[\u0000-\u001f\u007f]/u.test(attribute.key)) {
        add('INVALID_ATTRIBUTE', pos);
        invalid = true;
        continue;
      }
      const value = normalise(attribute);
      if (value === undefined) {
        add('INVALID_ATTRIBUTE_VALUE', pos);
        invalid = true;
      } else if (attributes.has(attribute.key)) {
        add('DUPLICATE_ATTRIBUTE_KEY', pos);
        invalid = true;
      } else {
        attributes.set(attribute.key, [attribute.type, value]);
      }
    }
    if (invalid) {
      invalidPoints++;
      continue;
    }
    const identity = JSON.stringify([...attributes].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
    if (sets.has(identity)) findings.push({ code: 'DUPLICATE_ATTRIBUTE_SET', point, firstPoint: sets.get(identity) });
    else sets.set(identity, point);
  }
  const ordinary = sets.size;
  const total = ordinary + Number(overflow !== null);
  if (total > input.limit) findings.push({ code: 'OBSERVED_CARDINALITY_OVER_LIMIT' });
  const limitStatus = total > input.limit ? 'over' : invalidPoints > 0 ? 'indeterminate' : 'within-observed';
  return {
    observedRows: input.points.length, ordinary, overflow: overflow !== null, total, invalidPoints,
    limit: input.limit, limitStatus, findings,
  };
}

function emit(result, code) {
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = code;
}

const args = process.argv.slice(2);
if (args.length !== 1) emit({ findings: [{ code: 'INVALID_USAGE' }] }, 2);
else {
  try {
    const data = await read(args[0]);
    const result = data.invalid ? data : inspect(data.value);
    if (result.invalid) emit({ findings: [{ code: result.invalid }] }, 2);
    else emit(result, result.findings.length ? 1 : 0);
  } catch {
    emit({ findings: [{ code: 'INPUT_UNREADABLE' }] }, 2);
  }
}
