#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_CASES = 512;
const MAX_TAGS = 64;
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isId = v => Number.isSafeInteger(v) && v >= 0;
const isTag = v => typeof v === 'string' && v.length <= 64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(v);

async function read(path) {
  let fd;
  try {
    fd = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await fd.stat()).isFile()) return { invalid: 'INPUT_UNREADABLE' };
    const buf = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buf.length) {
      const { bytesRead } = await fd.read(buf, length, buf.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) return { invalid: 'INPUT_TOO_LARGE' };
    try {
      return { data: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buf.subarray(0, length))) };
    } catch {
      return { invalid: 'INVALID_JSON' };
    }
  } catch {
    return { invalid: 'INPUT_UNREADABLE' };
  } finally {
    await fd?.close();
  }
}

function inspect(evals, manifest) {
  if (!object(evals) || !Array.isArray(evals.evals) || evals.evals.length > MAX_CASES) {
    return { invalid: 'INVALID_EVAL_LIST', input: 'evals' };
  }
  if (!object(manifest) || !Array.isArray(manifest.expectedTags) || manifest.expectedTags.length > MAX_TAGS ||
      !Array.isArray(manifest.caseTags) || manifest.caseTags.length > MAX_CASES) {
    return { invalid: 'INVALID_TAG_MANIFEST', input: 'manifest' };
  }
  const findings = [];
  const ids = new Map();
  const ambiguous = new Set();
  for (const [i, row] of evals.evals.entries()) {
    const evalRow = i + 1;
    if (!object(row) || !isId(row.id)) findings.push({ code: 'INVALID_EVAL_ID', evalRow });
    else if (ids.has(row.id)) {
      ambiguous.add(row.id);
      findings.push({ code: 'DUPLICATE_EVAL_ID', evalRow, firstEvalRow: ids.get(row.id) });
    } else ids.set(row.id, evalRow);
  }
  const expected = new Map();
  for (const [i, name] of manifest.expectedTags.entries()) {
    const expectedRow = i + 1;
    if (!isTag(name)) findings.push({ code: 'INVALID_EXPECTED_TAG', expectedRow });
    else if (expected.has(name)) findings.push({ code: 'DUPLICATE_EXPECTED_TAG', expectedRow, firstExpectedRow: expected.get(name) });
    else expected.set(name, expectedRow);
  }
  const caseLocations = new Map();
  const duplicatedMappings = new Set();
  const mapped = new Map();
  for (const [i, row] of manifest.caseTags.entries()) {
    const manifestRow = i + 1;
    if (!object(row) || !isId(row.id)) {
      findings.push({ code: 'INVALID_CASE_ID', manifestRow });
      continue;
    }
    if (caseLocations.has(row.id)) {
      duplicatedMappings.add(row.id);
      findings.push({ code: 'DUPLICATE_CASE_MAPPING', manifestRow, firstManifestRow: caseLocations.get(row.id) });
    } else caseLocations.set(row.id, manifestRow);
    if (!ids.has(row.id)) findings.push({ code: 'ORPHAN_CASE_ID', manifestRow });
    else if (ambiguous.has(row.id)) findings.push({ code: 'AMBIGUOUS_CASE_ID', manifestRow });
    if (!Array.isArray(row.tags) || row.tags.length > MAX_TAGS) {
      findings.push({ code: 'INVALID_CASE_TAGS', manifestRow });
      continue;
    }
    const tags = new Set();
    for (const [i, name] of row.tags.entries()) {
      const tag = i + 1;
      if (!isTag(name)) findings.push({ code: 'INVALID_CASE_TAG', manifestRow, tag });
      else if (tags.has(name)) findings.push({ code: 'DUPLICATE_CASE_TAG', manifestRow, tag });
      else tags.add(name);
    }
    if (ids.has(row.id) && !ambiguous.has(row.id) && !duplicatedMappings.has(row.id)) mapped.set(row.id, tags);
  }
  const covered = new Set();
  for (const [id, tags] of mapped) {
    if (duplicatedMappings.has(id)) continue;
    for (const name of tags) if (expected.has(name)) covered.add(name);
  }
  for (const [name, expectedRow] of expected) {
    if (!covered.has(name)) findings.push({ code: 'EXPECTED_TAG_UNCOVERED', expectedRow });
  }
  return { expected: expected.size, covered: covered.size, findings };
}

function emit(result, status) {
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = status;
}

const args = process.argv.slice(2);
if (args.length !== 2) emit({ findings: [{ code: 'INVALID_USAGE' }] }, 2);
else {
  try {
    const a = await read(args[0]);
    const b = a.invalid ? {} : await read(args[1]);
    const r = a.invalid ? { ...a, input: 'evals' } : b.invalid ? { ...b, input: 'manifest' } : inspect(a.data, b.data);
    if (r.invalid) emit({ findings: [{ code: r.invalid, input: r.input }] }, 2);
    else emit(r, r.findings.length ? 1 : 0);
  } catch {
    emit({ findings: [{ code: 'INPUT_UNREADABLE' }] }, 2);
  }
}
