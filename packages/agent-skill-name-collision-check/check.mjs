#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 128 * 1024;
const MAX_ROWS = 512;
const MAX_LISTS = 8;
const namePattern = /^(?!.*--)[a-z0-9]+(?:-[a-z0-9]+)*$/u;

const reject = (code, list, line) => {
  throw { code, ...(list === undefined ? {} : { list }), ...(line === undefined ? {} : { line }) };
};

async function readList(path, list) {
  let handle;
  try {
    handle = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await handle.stat()).isFile()) reject('INPUT_UNREADABLE', list);
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, null);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) reject('INPUT_TOO_LARGE', list);
    let source;
    try {
      source = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length));
    } catch {
      reject('INVALID_UTF8', list);
    }
    const rows = [];
    for (const [index, row] of source.split(/\r?\n/u).entries()) {
      const line = index + 1;
      if (row.trim() === '') continue;
      if (rows.length >= MAX_ROWS) reject('TOO_MANY_RECORDS', list, line);
      let value;
      try {
        value = JSON.parse(row);
      } catch {
        reject('INVALID_JSON', list, line);
      }
      const name = value?.name;
      if (value === null || typeof value !== 'object' || Array.isArray(value) ||
          !Object.hasOwn(value, 'name') || Object.keys(value).length !== 1 ||
          typeof name !== 'string' || name.length > 64 || !namePattern.test(name) ||
          // Reject duplicate JSON keys rather than grouping by the last value.
          !/^\s*\{\s*"name"\s*:\s*"[a-z0-9-]+"\s*\}\s*$/u.test(row)) {
        reject('INVALID_RECORD', list, line);
      }
      rows.push([name, { list, line }]);
    }
    return rows;
  } catch (error) {
    if (error && typeof error === 'object' && error.list === list) throw error;
    reject('INPUT_UNREADABLE', list);
  } finally {
    await handle?.close();
  }
}

async function main(paths) {
  if (paths.length < 2 || paths.length > MAX_LISTS) reject('INVALID_USAGE');
  const names = new Map();
  for (const [index, path] of paths.entries()) {
    for (const [name, location] of await readList(path, index + 1)) {
      if (!names.has(name)) names.set(name, []);
      names.get(name).push(location);
    }
  }
  const findings = [...names.values()]
    .filter(positions => positions[0].list !== positions.at(-1).list)
    .map(positions => ({ code: 'CROSS_LIST_NAME_COLLISION', positions }));
  console.log(JSON.stringify({ findings }, null, 2));
  return findings.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  const safe = error && typeof error === 'object' && !('stack' in error) && typeof error.code === 'string';
  console.log(JSON.stringify({ findings: [safe ? error : { code: 'INPUT_UNREADABLE' }] }, null, 2));
  process.exitCode = 2;
}
