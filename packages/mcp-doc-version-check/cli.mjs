#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_FILES = 16;
const MAX_BYTES = 256 * 1024;
const MAX_ROWS = 500;
const ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const EXACT = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const SELECTOR = /^(?:[~^]|[<>]=?|=)?v?(?:[0-9]+|[xX*])(?:\.(?:[0-9]+|[xX*])){0,2}(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const TAG = /^[A-Za-z][A-Za-z0-9_.-]*$/;
const usage = 'Usage: node cli.mjs <catalog.json> <result.json> [result.json ...]';

function isExact(value) {
  const match = EXACT.exec(value);
  return match !== null && !match[4]?.split('.').some((part) => /^0[0-9]+$/.test(part));
}

function isSelector(part) {
  if (!SELECTOR.test(part)) return false;
  const endpoint = part.replace(/^(?:[~^]|[<>]=?|=)?v?/, '');
  // Validate complete concrete endpoints individually; partial/wildcard selectors remain supported.
  return !/^[0-9]+\.[0-9]+\.[0-9]+(?:[-+]\S*)?$/.test(endpoint) || isExact(endpoint);
}

function classify(value) {
  if (typeof value !== 'string' || value.length > 128 || value !== value.trim()) throw new Error();
  if (isExact(value)) return 'exact';
  if (TAG.test(value)) return 'nonexact';
  const alternatives = value.split(/\s*\|\|\s*/u);
  if (alternatives.every((part) => {
    const interval = part.split(' - ');
    if (interval.length === 2) return interval.every(isSelector);
    return interval.length === 1 && part.replace(/([<>]=?|[~^=])[ \t]+/g, '$1')
      .split(/[ \t]+/).every(isSelector);
  })) return 'nonexact';
  throw new Error();
}

async function loadRows(path, type) {
  const file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error();
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) throw new Error();
    const input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length)));
    const rows = input?.[type];
    if (!Array.isArray(rows) || !rows.length || rows.length > MAX_ROWS) throw new Error();
    return rows;
  } finally {
    await file.close();
  }
}

function library(row) {
  if (typeof row?.library !== 'string' || !ID.test(row.library)) throw new Error();
  return row.library;
}

async function check(paths) {
  const catalog = new Map();
  const found = new Map();
  const report = (code, id) => found.set(code + ':' + id, { code, library: id });

  for (const row of await loadRows(paths[0], 'libraries')) {
    const id = library(row);
    if (catalog.has(id)) throw new Error();
    const exact = classify(row.version) === 'exact';
    catalog.set(id, exact ? row.version : null);
    if (!exact) report('CATALOG_VERSION_NOT_EXACT', id);
  }

  for (const path of paths.slice(1)) {
    for (const row of await loadRows(path, 'results')) {
      const id = library(row);
      if (!catalog.has(id)) throw new Error();
      const expected = catalog.get(id);
      if (!Object.hasOwn(row, 'version') || row.version === null || row.version === '') {
        report('RESULT_VERSION_MISSING', id);
      } else {
        const kind = classify(row.version);
        if (expected !== null && (kind !== 'exact' || row.version !== expected)) report('RESULT_VERSION_MISMATCH', id);
      }
    }
  }
  return { findings: [...found.keys()].sort().map((key) => found.get(key)) };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length < 2 || args.length > MAX_FILES || args.some((arg) => arg.startsWith('--'))) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const result = await check(args);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_SNAPSHOT: expected bounded local catalog and result fixtures');
    process.exitCode = 2;
  }
}
