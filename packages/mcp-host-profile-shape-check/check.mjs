import { constants, openSync, fstatSync, readSync, closeSync } from 'node:fs';

const LIMIT = 128 * 1024;
function readMetadata(path) {
  if (!path || path === '-' || path.startsWith('--')) throw new Error();
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > LIMIT) throw new Error();
    const buffer = Buffer.alloc(LIMIT + 1);
    let total = 0;
    while (total < buffer.length) {
      const size = readSync(fd, buffer, total, buffer.length - total, null);
      if (!size) break;
      total += size;
    }
    if (total > LIMIT) throw new Error();
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, total)));
  } finally {
    closeSync(fd);
  }
}
function record(input, required, optional = []) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || required.some((key) => !Object.hasOwn(input, key))
    || Object.keys(input).some((key) => !required.includes(key) && !optional.includes(key))) throw new Error();
}
function list(input, max) {
  if (!Array.isArray(input) || input.length > max) throw new Error();
}

const profiles = {
  'vscode-editor': { root: 'servers', extras: ['inputs', 'sandbox'] },
  'copilot-portable': { root: 'mcpServers', extras: [] },
};
const editorOnly = new Set(['envFile', 'dev', 'sandboxEnabled', 'sandbox', 'oauth']);
const portableOnly = new Set(['tools', 'oauthClientId']);
const manual = new Set(['env', 'headers', 'cwd', 'oauth', 'oauthClientId']);
const common = new Set(['type', 'command', 'args', 'env', 'cwd', 'url', 'headers']);
const transports = new Set(['stdio', 'http', 'sse']);

function keys(input, max) {
  list(input, max);
  if (input.some((item) => typeof item !== 'string' || !/^[A-Za-z_][A-Za-z_0-9-]{0,63}$/.test(item))
    || new Set(input).size !== input.length) throw new Error();
}
function check(input) {
  record(input, ['schemaVersion', 'source', 'target', 'rootKeys', 'entries']);
  if (input.schemaVersion !== 1 || typeof input.source !== 'string' || typeof input.target !== 'string'
    || !Object.hasOwn(profiles, input.source) || !Object.hasOwn(profiles, input.target)
    || input.source === input.target) throw new Error();
  const source = profiles[input.source], target = profiles[input.target];
  keys(input.rootKeys, 16);
  list(input.entries, 128);
  const findings = [];
  const counts = { supported: 0, manual: 0, editorOnly: 0, unsupported: 0 };
  if (!input.rootKeys.includes(source.root)) findings.push({ code: 'source-root-mismatch' });
  if (!input.rootKeys.includes(target.root)) findings.push({ code: 'target-root-mismatch' });
  input.rootKeys.forEach((key, rootIndex) => {
    if (key === source.root || key === target.root) return;
    findings.push({ rootIndex, code: source.extras.includes(key) ? 'editor-only-root' : 'unsupported-root' });
  });
  input.entries.forEach((entry, entryIndex) => {
    record(entry, ['transport', 'fieldKeys']);
    if (!transports.has(entry.transport)) throw new Error();
    keys(entry.fieldKeys, 32);
    const stdio = entry.transport === 'stdio';
    const destinationEditor = input.target === 'vscode-editor';
    if (!entry.fieldKeys.includes('type') || !entry.fieldKeys.includes(stdio ? 'command' : 'url')) {
      findings.push({ entryIndex, code: 'missing-common-field' });
    }
    entry.fieldKeys.forEach((key, fieldIndex) => {
      let classification;
      const sourceEditor = !destinationEditor;
      const mismatch = (stdio && ['url', 'headers', 'oauth', 'oauthClientId'].includes(key))
        || (!stdio && ['command', 'args', 'cwd', 'env', 'envFile', 'sandboxEnabled', 'sandbox'].includes(key));
      if (mismatch) classification = 'unsupported';
      else if (editorOnly.has(key)) classification = sourceEditor ? 'editorOnly' : 'unsupported';
      else if (portableOnly.has(key)) classification = 'unsupported';
      else if (common.has(key)) classification = manual.has(key) ? 'manual' : 'supported';
      else classification = 'unsupported';
      counts[classification]++;
      if (classification === 'supported') return;
      const code = { manual: 'manual-review', editorOnly: 'editor-only-field', unsupported: 'unsupported-field' }[classification];
      findings.push({ entryIndex, fieldIndex, code });
    });
  });
  return { schemaVersion: 1, entryCount: input.entries.length, counts, findings };
}
try {
  if (process.argv.length !== 3) throw new Error();
  const result = check(readMetadata(process.argv[2]));
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.findings.length) process.exitCode = 1;
} catch {
  process.stderr.write('invalid-metadata-input\n');
  process.exitCode = 2;
}
