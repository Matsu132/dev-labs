#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_FILES = 1024;
const MAX_REQUIRED = 256;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function segments(value) {
  if (typeof value !== 'string' || value.length > 512 || !value.isWellFormed() ||
      /[\u0000-\u001f\u007f\\:]/u.test(value)) return null;
  const parts = value.split('/');
  if (parts.length > 32 || parts.some(s => s === '' || s === '.' || s === '..')) return null;
  return parts;
}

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
      return { data: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))) };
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
  if (!object(input) || !Array.isArray(input.entries) || input.entries.length > MAX_FILES ||
      !Array.isArray(input.requiredCompanions) || input.requiredCompanions.length > MAX_REQUIRED) {
    return { invalid: 'INVALID_FIXTURE' };
  }
  const findings = [];
  const roots = new Set();
  const files = new Map();
  const requirements = new Map();
  let completeLayout = true;
  for (const [i, value] of input.entries.entries()) {
    const entry = i + 1;
    const parts = segments(value);
    if (!parts) {
      completeLayout = false;
      findings.push({ code: 'INVALID_ENTRY_PATH', entry });
    } else if (parts.length < 2) {
      completeLayout = false;
      findings.push({ code: 'ROOTLESS_FILE_ENTRY', entry });
    } else if (files.has(value)) {
      findings.push({ code: 'DUPLICATE_FILE_ENTRY', entry, firstEntry: files.get(value) });
    } else {
      roots.add(parts[0]);
      files.set(value, entry);
    }
  }
  // All unique regular files are indexed before comparing prefixes, regardless of row order.
  for (const [path, entry] of files) {
    for (let slash = path.indexOf('/'); slash !== -1; slash = path.indexOf('/', slash + 1)) {
      const ancestorEntry = files.get(path.slice(0, slash));
      if (ancestorEntry === undefined) continue;
      completeLayout = false;
      findings.push({ code: 'FILE_ANCESTOR_CONFLICT', entry, ancestorEntry });
      break; // One finding per descendant; identify the first ancestor from the top.
    }
  }
  for (const [i, value] of input.requiredCompanions.entries()) {
    const requirement = i + 1;
    if (!segments(value) || value === 'SKILL.md') findings.push({ code: 'INVALID_COMPANION_PATH', requirement });
    else if (requirements.has(value)) {
      findings.push({ code: 'DUPLICATE_COMPANION_PATH', requirement, firstRequirement: requirements.get(value) });
    } else requirements.set(value, requirement);
  }
  if (roots.size > 1) findings.push({ code: 'MULTIPLE_TOP_FOLDERS' });
  if (completeLayout && roots.size === 0) findings.push({ code: 'TOP_FOLDER_MISSING' });
  if (completeLayout && roots.size === 1) {
    const [root] = roots;
    if (!files.has(root + '/SKILL.md')) findings.push({ code: 'ROOT_SKILL_FILE_MISSING' });
    for (const [companion, requirement] of requirements) {
      if (!files.has(root + '/' + companion)) findings.push({ code: 'COMPANION_FILE_MISSING', requirement });
    }
  }
  return { roots: roots.size, files: files.size, comparisons: completeLayout && roots.size === 1, findings };
}

function emit(value, code) {
  console.log(JSON.stringify(value, null, 2));
  process.exitCode = code;
}
const args = process.argv.slice(2);
if (args.length !== 1) emit({ findings: [{ code: 'INVALID_USAGE' }] }, 2);
else {
  try {
    const r = await read(args[0]);
    const result = r.invalid ? r : inspect(r.data);
    if (result.invalid) emit({ findings: [{ code: result.invalid }] }, 2);
    else emit(result, result.findings.length ? 1 : 0);
  } catch {
    emit({ findings: [{ code: 'INPUT_UNREADABLE' }] }, 2);
  }
}
