#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { isBuiltin } from 'node:module';

const MAX_BYTES = 1024 * 1024;
const MAX_PACKAGES = 256;
const MAX_IMPORTS = 4096;
const MAX_DECLARATIONS = 512;
const packageName = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/u;
const fields = ['dependencies', 'optionalDependencies', 'peerDependencies', 'devDependencies'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validName = name => typeof name === 'string' && name.length <= 214 && packageName.test(name);

function output(findings, code) {
  console.log(JSON.stringify({ findings }, null, 2));
  process.exitCode = code;
}

async function readInput(path) {
  let file;
  try {
    file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await file.stat()).isFile()) return { code: 'INPUT_UNREADABLE' };
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) return { code: 'INPUT_TOO_LARGE' };
    try {
      return { value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))) };
    } catch {
      return { code: 'INVALID_JSON' };
    }
  } catch {
    return { code: 'INPUT_UNREADABLE' };
  } finally {
    await file?.close();
  }
}

function normaliseSpecifier(specifier) {
  if (typeof specifier !== 'string' || specifier.length === 0 || specifier.length > 512 ||
      /[\s\u0000-\u001f\u007f\\]/u.test(specifier)) return undefined;
  if (isBuiltin(specifier) || specifier === '.' || specifier === '..' || /^(?:\.\.?\/|\/|#|[a-z][a-z0-9+.-]*:)/iu.test(specifier)) {
    return null; // Non-bare imports, e.g. relative paths, import aliases, and URI schemes.
  }
  const parts = specifier.split('/');
  const nameCount = specifier.startsWith('@') ? 2 : 1;
  const name = parts.slice(0, nameCount).join('/');
  if (!validName(name) || parts.length < nameCount ||
      parts.slice(nameCount).some(part => !part || part === '.' || part === '..' || /[?#]/u.test(part))) {
    return undefined;
  }
  return name;
}

function check(input) {
  if (!object(input) || !Array.isArray(input.packages) || input.packages.length === 0 ||
      input.packages.length > MAX_PACKAGES || !Array.isArray(input.imports) || input.imports.length > MAX_IMPORTS) {
    return [[{ code: 'INVALID_INVENTORY' }], 2];
  }

  const byName = new Map();
  for (const [i, metadata] of input.packages.entries()) {
    const packageIndex = i + 1;
    if (!object(metadata) || !validName(metadata.name)) return [[{ code: 'INVALID_PACKAGE', packageIndex }], 2];
    const previous = byName.get(metadata.name);
    if (previous) return [[{ code: 'DUPLICATE_PACKAGE_NAME', packageIndices: [previous.packageIndex, packageIndex] }], 2];
    const maps = Object.create(null);
    for (const field of fields) {
      const value = Object.hasOwn(metadata, field) ? metadata[field] : {};
      if (!object(value) || Object.keys(value).length > MAX_DECLARATIONS ||
          Object.entries(value).some(([name, range]) => !validName(name) || typeof range !== 'string' ||
            range.length > 512 || range.trim() === '')) {
        return [[{ code: 'INVALID_DEPENDENCY_MAP', packageIndex, field }], 2];
      }
      maps[field] = value;
    }
    byName.set(metadata.name, { packageIndex, maps });
  }

  const findings = [];
  for (const [i, item] of input.imports.entries()) {
    const importIndex = i + 1;
    if (!object(item) || !validName(item.from)) return [[{ code: 'INVALID_IMPORT', importIndex }], 2];
    const source = byName.get(item.from);
    if (!source) return [[{ code: 'UNKNOWN_IMPORT_SOURCE', importIndex }], 2];
    const target = normaliseSpecifier(item.specifier);
    if (target === undefined) return [[{ code: 'INVALID_IMPORT_SPECIFIER', importIndex }], 2];
    if (target === null || target === item.from || !byName.has(target)) continue;
    const declared = fields.slice(0, 3).some(field => Object.hasOwn(source.maps[field], target));
    if (declared) continue;
    const code = Object.hasOwn(source.maps.devDependencies, target) ?
      'WORKSPACE_IMPORT_DEV_ONLY' : 'WORKSPACE_IMPORT_UNDECLARED';
    findings.push({ code, importIndex, packageIndex: source.packageIndex, targetPackageIndex: byName.get(target).packageIndex });
  }
  return [findings, findings.length ? 1 : 0];
}

if (process.argv.length !== 3) output([{ code: 'INVALID_USAGE' }], 2);
else {
  try {
    const data = await readInput(process.argv[2]);
    if (data.code) output([{ code: data.code }], 2);
    else output(...check(data.value));
  } catch {
    output([{ code: 'INPUT_UNREADABLE' }], 2);
  }
}
