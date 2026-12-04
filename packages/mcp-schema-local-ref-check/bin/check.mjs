import { constants, openSync, fstatSync, readSync, closeSync } from 'node:fs';

const LIMIT = 256 * 1024;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const schema = x => object(x) || typeof x === 'boolean';
const mapKeywords = ['$defs', 'definitions', 'properties', 'patternProperties', 'dependentSchemas'];
const listKeywords = ['allOf', 'anyOf', 'oneOf', 'prefixItems'];
const singleKeywords = ['additionalProperties', 'unevaluatedProperties', 'unevaluatedItems', 'additionalItems', 'contains', 'propertyNames', 'not', 'if', 'then', 'else', 'contentSchema'];
const changesBase = x => object(x) && (Object.hasOwn(x, '$id') || Object.hasOwn(x, 'id'));

function load(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || st.size > LIMIT) throw new Error();
    const buffer = Buffer.alloc(LIMIT + 1);
    let n = 0;
    while (n < buffer.length) {
      const got = readSync(fd, buffer, n, buffer.length - n, null);
      if (!got) break;
      n += got;
    }
    if (n > LIMIT) throw new Error();
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, n)));
  } finally { closeSync(fd); }
}

function children(x) {
  const out = [];
  for (const k of mapKeywords) if (object(x[k])) for (const value of Object.values(x[k])) out.push(value);
  for (const k of listKeywords) if (Array.isArray(x[k])) for (const value of x[k]) out.push(value);
  for (const k of singleKeywords) if (Object.hasOwn(x, k)) out.push(x[k]);
  if (Array.isArray(x.items)) { for (const value of x.items) out.push(value); }
  else if (Object.hasOwn(x, 'items')) out.push(x.items);
  if (object(x.dependencies)) for (const value of Object.values(x.dependencies)) if (schema(value)) out.push(value);
  return out.filter(object);
}

function classify(ref, root, positions, changed) {
  if (typeof ref !== 'string') return 'INVALID_REFERENCE';
  if (!ref.startsWith('#')) return 'UNSUPPORTED_REFERENCE';
  // The raw spelling is a URI fragment; UTF-8 and reserved literals can be percent-encoded.
  if (!/^[A-Za-z0-9._~!$&'()*+,;=:@/?%\-]*$/.test(ref.slice(1))) return 'INVALID_REFERENCE';
  let pointer;
  try { pointer = decodeURIComponent(ref.slice(1)); } catch { return 'INVALID_REFERENCE'; }
  if (pointer !== '' && !pointer.startsWith('/')) return 'UNSUPPORTED_REFERENCE';
  const tokens = pointer === '' ? [] : pointer.slice(1).split('/');
  if (tokens.some(x => /~(?![01])/.test(x))) return 'INVALID_REFERENCE';
  if (changed) return 'UNSUPPORTED_BASE';
  let value = root;
  for (const t of tokens) {
    const key = t.replace(/~1/g, '/').replace(/~0/g, '~');
    if (!object(value) && !Array.isArray(value)) return 'MISSING_TARGET';
    if (Array.isArray(value) && !/^(?:0|[1-9][0-9]*)$/.test(key)) return 'MISSING_TARGET';
    if (!Object.hasOwn(value, key)) return 'MISSING_TARGET';
    value = value[key];
    if (object(value) && positions.get(value) === true) return 'UNSUPPORTED_BASE';
  }
  return schema(value) ? 'FOUND_SCHEMA_SHAPE' : 'TARGET_NOT_SCHEMA_SHAPE';
}

function inspect(root, location) {
  if (!schema(root)) throw new Error();
  if (!object(root)) return [];
  const positions = new WeakMap();
  const refs = [];
  const stack = [[root, false]];
  while (stack.length) {
    const [x, parentChanged] = stack.pop();
    const changed = parentChanged || changesBase(x);
    positions.set(x, changed);
    if (Object.hasOwn(x, '$ref')) refs.push([x.$ref, changed]);
    const kids = children(x);
    for (let i = kids.length - 1; i >= 0; i--) stack.push([kids[i], changed]);
  }
  // Bound the output and pointer work even when the full saved catalog fits the byte cap.
  if (refs.length > 1024) throw new Error();
  return refs.map(([ref, changed], referenceIndex) => ({
    ...location, referenceIndex, code: classify(ref, root, positions, changed)
  }));
}

try {
  if (process.argv.length !== 3 || !process.argv[2]) throw new Error();
  const input = load(process.argv[2]);
  if (!object(input) || !Array.isArray(input.tools) || input.tools.length > 512) throw new Error();
  const refs = [];
  for (const [toolIndex, tool] of input.tools.entries()) {
    if (!object(tool)) throw new Error();
    for (const schemaField of ['inputSchema', 'outputSchema']) if (Object.hasOwn(tool, schemaField)) {
      refs.push(...inspect(tool[schemaField], { toolIndex, schemaField }));
      if (refs.length > 1024) throw new Error();
    }
  }
  console.log(JSON.stringify({ references: refs }));
  process.exitCode = refs.some(x => x.code !== 'FOUND_SCHEMA_SHAPE') ? 1 : 0;
} catch {
  console.log(JSON.stringify({ code: 'INVALID_INPUT' }));
  process.exitCode = 2;
}
