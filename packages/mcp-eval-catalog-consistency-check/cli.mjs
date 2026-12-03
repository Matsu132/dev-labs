#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_CATALOGS = 16;
const MAX_RECORDS = 500;
const MAX_ALLOWED = 128;
const NAME = /^[A-Za-z0-9_.-]{1,128}$/;
const CHECKERS = new Map([['exact-text', false], ['structured-result', false], ['tool-use', true]]);
const usage = 'Usage: node cli.mjs <tasks.json> [--catalog SERVER SNAPSHOT.json ...]';
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const identifier = (value) => typeof value === 'string' && NAME.test(value);

async function read(path) {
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
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length)));
  } finally {
    await file.close();
  }
}

async function catalogSet(options) {
  const catalogs = new Map();
  for (const [server, file] of options) {
    const catalog = await read(file);
    if (!record(catalog) || !Array.isArray(catalog.tools) || catalog.tools.length > MAX_RECORDS) throw new Error();
    const tools = new Set();
    for (const tool of catalog.tools) {
      if (!record(tool) || !identifier(tool.name) || tools.has(tool.name)) throw new Error();
      tools.add(tool.name);
    }
    catalogs.set(server, tools);
  }
  return catalogs;
}

function options(args) {
  if (!args[0] || args[0].startsWith('--') || (args.length - 1) % 3 ||
      args.length > 1 + 3 * MAX_CATALOGS) throw new Error();
  const pairs = new Map();
  for (let i = 1; i < args.length; i += 3) {
    const [flag, server, path] = args.slice(i, i + 3);
    if (flag !== '--catalog' || !identifier(server) || !path || path.startsWith('--') ||
        pairs.has(server)) throw new Error();
    pairs.set(server, path);
  }
  return { path: args[0], pairs };
}

function check(document, catalogs) {
  if (!record(document) || !Array.isArray(document.tasks) ||
      !document.tasks.length || document.tasks.length > MAX_RECORDS) throw new Error();
  const seen = new Set();
  const findings = [];
  for (const [taskIndex, entry] of document.tasks.entries()) {
    if (!record(entry) || !identifier(entry.id) || !identifier(entry.server) ||
        typeof entry.promptPresent !== 'boolean') throw new Error();
    const hasAllowed = Object.hasOwn(entry, 'allowedTools');
    if (hasAllowed && (!Array.isArray(entry.allowedTools) || entry.allowedTools.length > MAX_ALLOWED ||
        !entry.allowedTools.every(identifier))) throw new Error();
    const { id: taskId, server, allowedTools, checkerKind } = entry;
    const at = { taskIndex, taskId, server };
    const add = (code, extra) => findings.push({ code, ...at, ...extra });
    if (seen.has(taskId)) add('DUPLICATE_TASK_ID');
    else seen.add(taskId);
    if (!entry.promptPresent) add('PROMPT_NOT_DECLARED');
    if (checkerKind === undefined || checkerKind === null || checkerKind === '') add('CHECKER_KIND_MISSING');
    else if (!CHECKERS.has(checkerKind)) add('CHECKER_KIND_UNKNOWN');
    else if (CHECKERS.get(checkerKind) && hasAllowed && allowedTools.length === 0) add('TOOL_CHECKER_WITHOUT_ALLOWED_TOOLS');

    const catalog = catalogs.get(server);
    if (!catalog) add('CATALOG_UNKNOWN');
    else if (hasAllowed) {
      for (const tool of new Set(allowedTools)) {
        if (!catalog.has(tool)) add('TOOL_UNKNOWN', { tool });
      }
    }
  }
  const status = findings.some(({ code }) => code !== 'CATALOG_UNKNOWN') ? 'findings'
    : findings.length ? 'unknown' : 'consistent';
  return { status, findings };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    const { path, pairs } = options(args);
    const result = check(await read(path), await catalogSet(pairs));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'findings' ? 1 : result.status === 'unknown' ? 3 : 0;
  } catch {
    console.error('INVALID_INPUT: expected bounded local task and catalog fixtures');
    process.exitCode = 2;
  }
}
