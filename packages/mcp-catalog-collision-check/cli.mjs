#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_FILES = 16;
const MAX_BYTES = 256 * 1024;
const MAX_TOOLS = 500;
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const usage = 'Usage: node cli.mjs <catalog.json> <catalog.json> [catalog.json ...]';
const validId = (value) => typeof value === 'string' && IDENTIFIER.test(value);
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

async function readCatalog(path) {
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

function add(index, key, value) {
  if (!index.has(key)) index.set(key, []);
  index.get(key).push(value);
}

async function scan(paths) {
  const names = new Map();
  const descriptions = new Map();
  const catalogs = new Map();
  for (const path of paths) {
    const catalog = await readCatalog(path);
    if (!record(catalog) || !validId(catalog.label) || catalogs.has(catalog.label) ||
        !Array.isArray(catalog.tools) || catalog.tools.length > MAX_TOOLS) throw new Error();

    const localNames = new Map();
    const seen = new Set();
    let descriptionBytes = 0;
    for (const tool of catalog.tools) {
      if (!record(tool) || !validId(tool.server) || !validId(tool.name) ||
          (tool.description !== undefined && typeof tool.description !== 'string')) throw new Error();
      const id = tool.server + ':' + tool.name;
      if (seen.has(id)) throw new Error();
      seen.add(id);

      add(localNames, tool.name, tool.server);
      if (tool.description !== undefined) {
        descriptionBytes += Buffer.byteLength(tool.description, 'utf8');
        const normalized = tool.description.trim().replace(/\s+/gu, ' ').toLowerCase();
        if (normalized) add(descriptions, normalized, { label: catalog.label, name: tool.name });
      }
    }
    for (const [name, servers] of localNames) add(names, name, { label: catalog.label, count: servers.length });
    catalogs.set(catalog.label, { label: catalog.label, toolCount: catalog.tools.length, descriptionBytes });
  }

  const findings = [];
  for (const [name, entries] of names) {
    const sorted = entries.sort((a, b) => compare(a.label, b.label));
    if (sorted.length > 1) {
      findings.push({ code: 'CROSS_CATALOG_NAME', name, catalogs: sorted.map(({ label }) => label) });
    }
    for (const { label, count } of sorted) {
      if (count > 1) findings.push({ code: 'WITHIN_CATALOG_NAME', name, catalog: label, occurrences: count });
    }
  }

  for (const entries of descriptions.values()) {
    if (entries.length < 2) continue;
    const tools = new Map();
    for (const { label, name } of entries) {
      const id = label + ':' + name;
      if (!tools.has(id)) tools.set(id, { catalog: label, name, occurrences: 0 });
      tools.get(id).occurrences += 1;
    }
    const sorted = [...tools.entries()].sort(([a], [b]) => compare(a, b)).map(([, tool]) => tool);
    findings.push({ code: 'IDENTICAL_DESCRIPTION', tools: sorted });
  }
  findings.sort((a, b) => compare(JSON.stringify(a), JSON.stringify(b)));
  return { catalogs: [...catalogs.values()].sort((a, b) => compare(a.label, b.label)), findings };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length < 2 || args.length > MAX_FILES || args.some((arg) => arg.startsWith('--'))) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const result = await scan(args);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_CATALOG: expected distinct labels and bounded local catalog snapshots');
    process.exitCode = 2;
  }
}
