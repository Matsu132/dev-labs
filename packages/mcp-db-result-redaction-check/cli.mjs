#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_COLUMNS = 128;
const MAX_ROWS = 500;
const MAX_PATTERNS = 128;
const PATTERN = /^\*?[A-Za-z0-9_][A-Za-z0-9_. -]{0,63}\*?$/;
const usage = 'Usage: node cli.mjs <policy.json> <result.json>';
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const name = (value) => typeof value === 'string' && value.length > 0 && value.length <= 128 &&
  value.trim() === value && !/[\x00-\x1f\x7f]/u.test(value);
const boundedArray = (value, n) => Array.isArray(value) && value.length <= n;

async function read(path) {
  const file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error();
    const bytes = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await file.read(bytes, length, bytes.length - length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) throw new Error();
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
  } finally {
    await file.close();
  }
}

function compile(pattern) {
  if (typeof pattern !== 'string' || !PATTERN.test(pattern) || pattern !== pattern.trim()) throw new Error();
  const needle = pattern.replace(/^\*|\*$/g, '').toLowerCase();
  if (needle !== needle.trim()) throw new Error();
  const anyBefore = pattern.startsWith('*');
  const anyAfter = pattern.endsWith('*');
  if (anyBefore && anyAfter) return (column) => column.includes(needle);
  if (anyBefore) return (column) => column.endsWith(needle);
  if (anyAfter) return (column) => column.startsWith(needle);
  return (column) => column === needle;
}

function policyOf(input) {
  if (!record(input) || !boundedArray(input.sensitivePatterns, MAX_PATTERNS) ||
      !input.sensitivePatterns.length || !boundedArray(input.rules, MAX_PATTERNS)) throw new Error();
  const sensitive = input.sensitivePatterns.map(compile);
  const rules = input.rules.map((rule) => {
    if (!record(rule) || !['absent', 'masked'].includes(rule.treatment)) throw new Error();
    if (rule.treatment === 'masked' &&
        (typeof rule.marker !== 'string' || !rule.marker.trim() || rule.marker.length > 128)) throw new Error();
    if (rule.treatment === 'absent' && Object.hasOwn(rule, 'marker')) throw new Error();
    return { matches: compile(rule.pattern), treatment: rule.treatment, marker: rule.marker };
  });
  return { sensitive, rules };
}

function verify(table, policy) {
  if (!record(table) || !boundedArray(table.columns, MAX_COLUMNS) ||
      !boundedArray(table.rows, MAX_ROWS) || !table.columns.every(name) ||
      !table.rows.every((row) => Array.isArray(row) && row.length === table.columns.length)) throw new Error();
  const findings = [];
  table.columns.forEach((label, columnIndex) => {
    const normalized = label.toLowerCase();
    const applied = policy.rules.filter(({ matches }) => matches(normalized));
    if (applied.length === 0) {
      if (policy.sensitive.some((matches) => matches(normalized))) findings.push({ code: 'UNKNOWN_SENSITIVE_COLUMN', columnIndex });
      return;
    }
    const rule = applied[0];
    if (applied.some(({ treatment, marker }) => treatment !== rule.treatment || marker !== rule.marker)) {
      findings.push({ code: 'CONFLICTING_POLICY_RULES', columnIndex });
      return;
    }
    if (rule.treatment === 'absent') {
      findings.push({ code: 'SENSITIVE_COLUMN_PRESENT', columnIndex });
      return;
    }
    let affectedRows = 0;
    for (const row of table.rows) if (row[columnIndex] !== rule.marker) affectedRows += 1;
    if (affectedRows) findings.push({ code: 'SENSITIVE_COLUMN_NOT_MASKED', columnIndex, affectedRows });
  });
  return { rowCount: table.rows.length, findings };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    if (args.length !== 2 || args.some((arg) => arg.startsWith('--'))) throw new Error();
    const policy = policyOf(await read(args[0]));
    const result = verify(await read(args[1]), policy);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_INPUT: expected bounded local policy and tabular result fixtures');
    process.exitCode = 2;
  }
}
