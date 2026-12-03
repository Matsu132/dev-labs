#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_PATHS = 256;
const MAX_OPERATIONS = 1024;
const MAX_PARAMETERS = 128;
const NAME_LIMIT = 56;
const METHODS = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query']);
const usage = 'Usage: node cli.mjs <openapi.json>';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasText = (value) => typeof value === 'string' && value.trim() !== '';
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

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

function projectedName(id) {
  return id.split('__', 1)[0]
    .replace(/[\p{White_Space}\x1c-\x1f.-]+/gu, '_')
    .replace(/[^A-Za-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, NAME_LIMIT);
}

function parameterOf(ref, doc) {
  if (typeof ref !== 'string' || !ref.startsWith('#/components/parameters/')) return null;
  try {
    const token = decodeURIComponent(ref.slice('#/components/parameters/'.length));
    if (!token || /\/|~(?![01])/u.test(token)) return null;
    const name = token.replace(/~1/g, '/').replace(/~0/g, '~');
    const definitions = doc.components?.parameters;
    if (!object(definitions) || !Object.hasOwn(definitions, name)) return null;
    const selected = definitions[name];
    // Resolve one in-document component only; chained and nonlocal references remain unchecked.
    return object(selected) && !Object.hasOwn(selected, '$ref') ? selected : null;
  } catch {
    return null;
  }
}

function pathParameters(entries, doc) {
  const names = new Set();
  let unresolved = false;
  let invalid = false;
  if (entries === undefined) return { names, unresolved, invalid };
  if (!Array.isArray(entries) || entries.length > MAX_PARAMETERS) return { names, unresolved, invalid: true };
  for (const item of entries) {
    if (!object(item)) {
      invalid = true;
      continue;
    }
    const isReference = Object.hasOwn(item, '$ref');
    const parameter = isReference ? parameterOf(item.$ref, doc) : item;
    if (parameter === null) {
      unresolved = true;
      continue;
    }
    if (parameter.in === 'path') {
      if (!hasText(parameter.name)) invalid = true;
      else names.add(parameter.name);
    } else if (!hasText(parameter.in) || !hasText(parameter.name)) invalid = true;
  }
  return { names, unresolved, invalid };
}

function addGroup(groups, name, location) {
  if (!groups.has(name)) groups.set(name, []);
  groups.get(name).push(location);
}

function inspect(doc) {
  if (!object(doc) || !/^3\.[0-9]+\.[0-9]+$/.test(typeof doc.openapi === 'string' ? doc.openapi : '') ||
      !object(doc.paths)) throw new Error();
  const paths = Object.keys(doc.paths).filter((path) => path.startsWith('/')).sort(compare);
  if (paths.length > MAX_PATHS) throw new Error();
  const findings = [];
  const exact = new Map();
  const projections = new Map();
  let operations = 0;
  for (const [pathIndex, path] of paths.entries()) {
    const root = { pathIndex };
    if (path.length <= 256 && /^\/[A-Za-z0-9_./{}:%-]*$/.test(path) && !path.startsWith('//')) root.path = path;
    const item = doc.paths[path];
    if (!object(item)) {
      findings.push({ code: 'INVALID_PATH_ITEM', ...root });
      continue;
    }
    if (Object.hasOwn(item, '$ref')) {
      findings.push({ code: 'UNSUPPORTED_PATH_ITEM_REFERENCE', ...root });
      continue;
    }
    const templates = new Set([...path.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]));
    const shared = pathParameters(item.parameters, doc);
    for (const method of METHODS) {
      if (!Object.hasOwn(item, method)) continue;
      operations += 1;
      if (operations > MAX_OPERATIONS) throw new Error();
      const location = { ...root, method };
      const operation = item[method];
      if (!object(operation)) {
        findings.push({ code: 'INVALID_OPERATION', ...location });
        continue;
      }
      const id = operation.operationId;
      if (typeof id === 'string' && id.length <= 256 && /^[A-Za-z0-9_. -]+$/.test(id)) location.operationId = id;
      const add = (code) => findings.push({ code, ...location });
      if (!hasText(id)) add('MISSING_OPERATION_ID');
      else {
        if ([...id].length > NAME_LIMIT) add('OPERATION_ID_TOO_LONG');
        if (id.includes('__')) add('OPERATION_ID_DOUBLE_UNDERSCORE');
        addGroup(exact, id, location);
        const projection = projectedName(id);
        if (!projection) add('EMPTY_PROJECTED_NAME');
        else addGroup(projections, projection, { id, location });
      }
      if (!hasText(operation.summary) && !hasText(operation.description)) add('MISSING_OPERATION_TEXT');
      const own = pathParameters(operation.parameters, doc);
      if (shared.invalid || own.invalid) add('INVALID_PARAMETER_LIST');
      if (shared.unresolved || own.unresolved) add('UNRESOLVED_PARAMETER_REFERENCE');
      if (shared.invalid || own.invalid || shared.unresolved || own.unresolved) continue;
      const declared = new Set([...shared.names, ...own.names]);
      // Counts, not arbitrary parameter names, are enough to locate drift in the Paths entry.
      const missing = [...templates].filter((name) => !declared.has(name)).length;
      const unexpected = [...declared].filter((name) => !templates.has(name)).length;
      if (missing) findings.push({ code: 'MISSING_PATH_PARAMETER', ...location, count: missing });
      if (unexpected) findings.push({ code: 'UNEXPECTED_PATH_PARAMETER', ...location, count: unexpected });
    }
  }
  if (!operations) findings.push({ code: 'NO_OPERATIONS' });
  for (const entries of exact.values()) {
    if (entries.length > 1) findings.push({ code: 'DUPLICATE_OPERATION_ID', operations: entries });
  }
  for (const entries of projections.values()) {
    if (new Set(entries.map(({ id }) => id)).size > 1) {
      findings.push({ code: 'PROJECTED_NAME_COLLISION', operations: entries.map(({ location }) => location) });
    }
  }
  return { findings };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    if (args.length !== 1 || args[0].startsWith('--')) throw new Error();
    const result = inspect(await read(args[0]));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_INPUT: expected one bounded local OpenAPI 3 JSON document');
    process.exitCode = 2;
  }
}
