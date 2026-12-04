#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_EXPECTATIONS = 4096;
const fields = ['passed', 'failed', 'total'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

async function read(path) {
  let file;
  try {
    file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await file.stat()).isFile()) return { invalid: 'INPUT_UNREADABLE' };
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, null);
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
    await file?.close();
  }
}

function inspect(input) {
  if (!isObject(input)) return { invalid: 'INVALID_FIXTURE' };
  const findings = [];
  let computed = null;
  if (!Object.hasOwn(input, 'expectations')) findings.push({ code: 'EXPECTATIONS_MISSING' });
  else if (!Array.isArray(input.expectations) || input.expectations.length > MAX_EXPECTATIONS) {
    findings.push({ code: 'INVALID_EXPECTATIONS_ARRAY' });
  } else {
    const counts = { passed: 0, failed: 0, total: input.expectations.length };
    for (const [index, row] of input.expectations.entries()) {
      if (!isObject(row) || !Object.hasOwn(row, 'passed') || typeof row.passed !== 'boolean') {
        findings.push({ code: 'INVALID_EXPECTATION_RESULT', row: index + 1 });
      } else counts[row.passed ? 'passed' : 'failed']++;
    }
    if (counts.passed + counts.failed === counts.total) computed = counts;
  }
  if (!Object.hasOwn(input, 'summary')) findings.push({ code: 'SUMMARY_MISSING' });
  else if (!isObject(input.summary)) findings.push({ code: 'INVALID_SUMMARY' });
  else {
    const valid = new Set();
    for (const field of fields) {
      if (!Object.hasOwn(input.summary, field)) findings.push({ code: 'SUMMARY_COUNT_MISSING', field });
      else if (!Number.isSafeInteger(input.summary[field]) || input.summary[field] < 0) {
        findings.push({ code: 'INVALID_SUMMARY_COUNT', field });
      } else {
        valid.add(field);
        if (computed !== null && computed[field] !== input.summary[field]) {
          findings.push({ code: 'SUMMARY_COUNT_MISMATCH', field });
        }
      }
    }
    if (valid.size === fields.length &&
        BigInt(input.summary.passed) + BigInt(input.summary.failed) !== BigInt(input.summary.total)) {
      findings.push({ code: 'SUMMARY_ARITHMETIC_MISMATCH' });
    }
  }
  return { computed, coverage: computed === null ? 'incomplete' : computed.total === 0 ? 'empty' : 'present', findings };
}

function emit(value, code) {
  console.log(JSON.stringify(value, null, 2));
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
