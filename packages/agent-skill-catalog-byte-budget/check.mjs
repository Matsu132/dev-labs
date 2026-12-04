#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_ROWS = 512;
const MAX_FIELD_UNITS = 16384;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const field = v => typeof v === 'string' && v.length <= MAX_FIELD_UNITS && v.isWellFormed();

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

function inspect(input) {
  if (!object(input) || !Number.isSafeInteger(input.budgetBytes) || input.budgetBytes < 0 ||
      !Array.isArray(input.catalog) || input.catalog.length > MAX_ROWS) return { invalid: 'INVALID_FIXTURE' };
  let totalBytes = 0;
  let firstAtOrOver = null;
  let firstOver = null;
  const rows = [];
  for (const [i, entry] of input.catalog.entries()) {
    const row = i + 1;
    if (!object(entry) || !field(entry.name) || !field(entry.description)) return { invalid: 'INVALID_ROW', row };
    const nameBytes = Buffer.byteLength(entry.name, 'utf8');
    const descriptionBytes = Buffer.byteLength(entry.description, 'utf8');
    const bytes = nameBytes + descriptionBytes;
    totalBytes += bytes;
    if (firstAtOrOver === null && totalBytes >= input.budgetBytes) firstAtOrOver = row;
    if (firstOver === null && totalBytes > input.budgetBytes) firstOver = row;
    rows.push({ row, nameBytes, descriptionBytes, bytes, cumulativeBytes: totalBytes });
  }
  return { budgetBytes: input.budgetBytes, totalBytes, firstAtOrOver, firstOver, rows,
    findings: firstOver === null ? [] : [{ code: 'CATALOG_BUDGET_EXCEEDED', row: firstOver }] };
}

function emit(data, status) {
  console.log(JSON.stringify(data, null, 2));
  process.exitCode = status;
}
const args = process.argv.slice(2);
if (args.length !== 1) emit({ findings: [{ code: 'INVALID_USAGE' }] }, 2);
else {
  try {
    const readResult = await read(args[0]);
    const r = readResult.invalid ? readResult : inspect(readResult.value);
    if (r.invalid) emit({ findings: [{ code: r.invalid, ...(r.row === undefined ? {} : { row: r.row }) }] }, 2);
    else emit(r, r.findings.length ? 1 : 0);
  } catch {
    emit({ findings: [{ code: 'INPUT_UNREADABLE' }] }, 2);
  }
}
