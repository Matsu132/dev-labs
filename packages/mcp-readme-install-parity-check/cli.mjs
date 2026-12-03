#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const LIMIT = 128;
const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const RUNTIME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const DEFAULTS = new Map([['npm', 'npx'], ['pypi', 'uvx'], ['oci', 'docker']]);
const KNOWN_RUNTIMES = new Set(DEFAULTS.values());
const SWITCHES = new Map([
  ['npx', new Set(['-y', '--yes', '--no', '--quiet'])],
  ['uvx', new Set(['-q', '--quiet', '--no-cache', '--offline'])],
  ['docker', new Set(['--rm', '-i', '-t', '-it', '-ti', '--interactive', '--tty'])],
]);
const usage = 'Usage: node cli.mjs <README.md> <server.json>';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value) => typeof value === 'string' && value.length > 0 && value.length <= 256 && value.trim() === value;
const bounded = (ary) => Array.isArray(ary) && ary.length <= LIMIT;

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
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length));
  } finally {
    await file.close();
  }
}

function manifestPackages(document) {
  if (!object(document) || !bounded(document.packages) || !document.packages.length) throw new Error();
  const packages = [];
  for (const [index, pkg] of document.packages.entries()) {
    if (!object(pkg) || !text(pkg.identifier) || !text(pkg.registryType) ||
        (Object.hasOwn(pkg, 'runtimeHint') && (!text(pkg.runtimeHint) || !RUNTIME.test(pkg.runtimeHint))) ||
        (Object.hasOwn(pkg, 'version') && !text(pkg.version))) throw new Error();
    const command = pkg.runtimeHint ?? DEFAULTS.get(pkg.registryType);
    if (!command) continue;
    const env = Object.hasOwn(pkg, 'environmentVariables') ? pkg.environmentVariables : [];
    if (!bounded(env)) throw new Error();
    const declared = new Map();
    for (const item of env) {
      if (!object(item) || typeof item.name !== 'string' || !ENV_NAME.test(item.name) ||
          declared.has(item.name) || (Object.hasOwn(item, 'isRequired') && typeof item.isRequired !== 'boolean')) throw new Error();
      declared.set(item.name, item.isRequired === true);
    }
    packages.push({ index, command, id: pkg.identifier, version: pkg.version, type: pkg.registryType, declared, documented: new Set() });
  }
  if (!packages.length) throw new Error();
  return packages;
}

function* jsonBlocks(markdown) {
  let fence;
  let line = 0;
  for (const original of markdown.split(/\r?\n/)) {
    line += 1;
    const match = /^ {0,3}(~{3,}|\x60{3,})(.*)$/u.exec(original);
    if (!fence) {
      if (match) fence = { char: match[1][0], length: match[1].length, json: match[2].trim().toLowerCase() === 'json', line, body: [] };
    } else if (match && match[1][0] === fence.char && match[1].length >= fence.length && match[2].trim() === '') {
      if (fence.json) yield { line: fence.line, body: fence.body.join('\n') };
      fence = undefined;
    } else if (fence.json) fence.body.push(original);
  }
  if (fence?.json) yield { line: fence.line };
}

function packageToken(command, args) {
  let at = 0;
  if (command === 'docker') {
    if (args[at++] !== 'run') return { unsupported: true };
  }
  for (; at < args.length; at += 1) {
    const value = args[at];
    if (value === '--') return { token: args[at + 1] };
    if (!value.startsWith('-')) return { token: value };
    if (!SWITCHES.get(command)?.has(value)) return { unsupported: true };
  }
  return {};
}

function matchesPackage(pkg, token) {
  if (token === undefined) return false;
  if (pkg.type === 'pypi') {
    const normalize = (name) => name.toLowerCase().replace(/[._-]+/g, '-');
    const [id, version, ...rest] = token.split('==');
    return !rest.length && normalize(id) === normalize(pkg.id) &&
      (version === undefined || (pkg.version !== undefined && pkg.version === version));
  }
  if (token === pkg.id) return true;
  if (!pkg.version) return false;
  if (pkg.type === 'npm') return token === pkg.id + '@' + pkg.version;
  if (pkg.type === 'oci') return token === pkg.id + ':' + pkg.version;
  return false;
}

function verify(markdown, packages) {
  const findings = [];
  let count = 0;
  let snippets = 0;
  for (const { line, body } of jsonBlocks(markdown)) {
    count += 1;
    if (count > LIMIT) throw new Error();
    let block;
    try {
      block = JSON.parse(body);
    } catch {
      findings.push({ code: 'INVALID_JSON_BLOCK', line });
      continue;
    }
    if (!object(block)) continue;
    for (const key of ['mcpServers', 'servers']) {
      if (!Object.hasOwn(block, key)) continue;
      if (!object(block[key]) || Object.keys(block[key]).length > LIMIT) throw new Error();
      const local = Object.values(block[key]).filter((entry) => object(entry) && Object.hasOwn(entry, 'command'));
      for (const [index, entry] of local.entries()) {
        snippets += 1;
        if (snippets > LIMIT) throw new Error();
        const where = { line, config: key, index };
        if (KNOWN_RUNTIMES.has(entry.command)) where.command = entry.command;
        const args = Object.hasOwn(entry, 'args') ? entry.args : [];
        const env = Object.hasOwn(entry, 'env') ? entry.env : {};
        if (!text(entry.command) || !boundedArrayOfText(args) || !object(env) ||
            Object.keys(env).length > LIMIT || !Object.keys(env).every((name) => ENV_NAME.test(name))) {
          findings.push({ code: 'INVALID_CLIENT_CONFIG', ...where });
          continue;
        }
        const candidates = packages.filter(({ command }) => command === entry.command);
        if (!candidates.length) {
          findings.push({ code: 'COMMAND_NOT_DECLARED', ...where });
          continue;
        }
        const { token, unsupported } = packageToken(entry.command, args);
        if (unsupported) {
          findings.push({ code: 'UNSUPPORTED_ARGUMENT_LAYOUT', ...where });
          continue;
        }
        const matched = candidates.filter((pkg) => matchesPackage(pkg, token));
        if (!matched.length) {
          findings.push({ code: 'PACKAGE_ARGUMENT_NOT_DECLARED', ...where });
          continue;
        }
        const names = Object.keys(env).sort();
        for (const pkg of matched) for (const name of names) pkg.documented.add(name);
        for (const name of names) {
          if (!matched.some(({ declared }) => declared.has(name))) findings.push({ code: 'README_ENV_NOT_DECLARED', ...where, name });
        }
      }
    }
  }
  if (!snippets) findings.push({ code: 'NO_CLIENT_CONFIG' });
  for (const { index, declared, documented } of packages) {
    for (const name of [...declared.keys()].sort()) {
      if (declared.get(name) && !documented.has(name)) findings.push({ code: 'REQUIRED_ENV_NOT_DOCUMENTED', packageIndex: index, name });
    }
  }
  return { findings };
}
const boundedArrayOfText = (args) => bounded(args) && args.every(text);

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    if (args.length !== 2 || args.some((arg) => arg.startsWith('--'))) throw new Error();
    const packages = manifestPackages(JSON.parse(await read(args[1])));
    const result = verify(await read(args[0]), packages);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_INPUT: expected bounded local README and server manifest fixtures');
    process.exitCode = 2;
  }
}
