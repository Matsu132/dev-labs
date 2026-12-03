#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { basename } from 'node:path';

const MAX_BYTES = 256 * 1024;
const MAX_PACKAGES = 64;
const FILES = ['server.json', 'package.json', 'pyproject.toml', 'manifest.json', 'plugin.json'];
const VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const usage = 'Usage: node cli.mjs [--lockstep-package-index N ...] <manifest> [manifest ...]';
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function semver(value) {
  if (typeof value !== 'string' || value.length > 128 || value !== value.trim()) return false;
  const match = VERSION.exec(value);
  return match !== null && !match[4]?.split('.').some((part) => /^0[0-9]+$/.test(part));
}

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
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length));
  } finally {
    await file.close();
  }
}

function minimalToml(input) {
  const lines = input.split(/\r?\n/).filter((line) => !/^[ \t]*(?:#.*)?$/.test(line));
  if (lines.length < 1 || lines.length > 2 || !/^[ \t]*\[project\][ \t]*(?:#.*)?$/.test(lines[0])) throw new Error();
  if (lines.length === 1) return {};
  const match = /^[ \t]*version[ \t]*=[ \t]*(?:"([^"\\]*)"|'([^']*)')[ \t]*(?:#.*)?$/.exec(lines[1]);
  if (!match) throw new Error();
  return { version: match[1] ?? match[2] };
}

function options(args) {
  if (args.length > FILES.length + 2 * MAX_PACKAGES) throw new Error();
  const files = new Map();
  const indexes = new Set();
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--lockstep-package-index') {
      const raw = args[++i];
      if (typeof raw !== 'string' || !/^(0|[1-9][0-9]?)$/.test(raw) || Number(raw) >= MAX_PACKAGES || indexes.has(Number(raw))) throw new Error();
      indexes.add(Number(raw));
    } else {
      const key = basename(args[i]);
      if (args[i].startsWith('--') || !FILES.includes(key) || files.has(key)) throw new Error();
      files.set(key, args[i]);
    }
  }
  if (indexes.size && !files.has('server.json')) throw new Error();
  return { files, indexes };
}

async function check(files, indexes) {
  const findings = [];
  const versioned = [];
  let readable = 0;
  let invalid = false;
  function field(file, path, value) {
    if (semver(value)) return { file, path, version: value };
    findings.push({ code: 'INVALID_SEMVER', file, path });
    return null;
  }
  for (const file of FILES) {
    if (!files.has(file)) continue;
    try {
      const raw = await read(files.get(file));
      const manifest = file === 'pyproject.toml' ? minimalToml(raw) : JSON.parse(raw);
      if (!object(manifest)) throw new Error();
      readable += 1;
      const top = field(file, file === 'pyproject.toml' ? 'project.version' : '/version', manifest.version);
      if (top) versioned.push(top);
      if (file === 'server.json' && indexes.size) {
        const packages = manifest.packages;
        if (!Array.isArray(packages) || packages.length > MAX_PACKAGES) {
          findings.push({ code: 'INVALID_LOCKSTEP_INDEX', file, path: '/packages' });
          invalid = true;
          continue;
        }
        for (const index of [...indexes].sort((a, b) => a - b)) {
          const path = '/packages/' + index;
          if (!object(packages[index])) {
            findings.push({ code: 'INVALID_LOCKSTEP_INDEX', file, path });
            invalid = true;
            continue;
          }
          const entry = field(file, path + '/version', packages[index].version);
          if (top && entry && top.version !== entry.version) {
            findings.push({ code: 'SERVER_PACKAGE_VERSION_DRIFT', fields: [top, entry] });
          }
        }
      }
    } catch {
      findings.push({ code: 'UNREADABLE_MANIFEST', file });
      invalid = true;
    }
  }
  for (let i = 0; i < versioned.length; i += 1) {
    for (const other of versioned.slice(i + 1)) {
      if (versioned[i].version !== other.version) {
        findings.push({ code: 'MANIFEST_VERSION_DRIFT', fields: [versioned[i], other] });
      }
    }
  }
  if (readable < 2) findings.push({ code: 'INSUFFICIENT_INPUT' });
  return { findings, status: invalid || readable < 2 ? 2 : findings.length ? 1 : 0 };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else {
  try {
    const { files, indexes } = options(args);
    const { findings, status } = await check(files, indexes);
    console.log(JSON.stringify({ findings }, null, 2));
    process.exitCode = status;
  } catch {
    console.error(usage);
    process.exitCode = 2;
  }
}
