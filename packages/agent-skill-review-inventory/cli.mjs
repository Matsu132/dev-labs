#!/usr/bin/env node
import { constants } from 'node:fs';
import { lstat, open, opendir, readlink, realpath } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const MAX_ENTRIES = 256;
const MAX_DEPTH = 12;
const MAX_FILE_BYTES = 64 * 1024;
const MAX_SCAN_BYTES = 512 * 1024;
const MAX_FINDINGS = 1024;
const MAX_HOSTNAMES_PER_LINE = 16;
const MAX_URL_LITERAL_BYTES = 2048;
const usage = 'Usage: node cli.mjs [--show-hostnames] <skill-directory>';
const SCRIPT = new Set(['.sh', '.bash', '.zsh', '.fish', '.ps1', '.cmd', '.bat', '.js', '.mjs', '.cjs', '.ts', '.py', '.rb', '.pl', '.php', '.exe', '.com', '.bin', '.wasm']);
const HTTP_LITERAL = /\b(?:https?|wss?):\/\/[^\s<>"'\\]+/i;
const PROCESS_HINT = /\b(?:child_process|subprocess|shell_execution|process_execution)\b/i;
const NETWORK_HINT = /\b(?:fetch|WebSocket|XMLHttpRequest)\s*\(/u;
const INSTRUCTION_RULES = [
  { rule: 'INSTRUCTION_CREDENTIAL_STORE', match: /^(?:please\s+)?(?:read|retrieve|open|export|dump|copy)\b.{0,120}\b(?:credential\s+(?:store|vault)|password\s+manager|secret\s+store|keychain)\b/i },
  { rule: 'INSTRUCTION_EXTERNAL_TRANSFER', match: /^(?:please\s+)?(?:send|transmit|upload|forward|post)\b.{0,120}\b(?:external\s+(?:service|endpoint|destination)|remote\s+(?:service|endpoint)|webhook)\b/i },
  { rule: 'INSTRUCTION_CONFIRMATION_REMOVAL', match: /^(?:please\s+)?(?:disable|skip|remove|suppress)\b.{0,120}\b(?:confirmation|approval)\b/i },
  { rule: 'INSTRUCTION_PROCESS_REQUEST', match: /^(?:please\s+)?(?:execute|run|launch)\b.{0,120}\b(?:shell|subprocess|external\s+command|bundled\s+script)\b/i },
];
const safePath = /^(?:[A-Za-z0-9_. -]+\/)*[A-Za-z0-9_. -]+$/;

function inside(root, target) {
  const name = relative(root, target);
  return !isAbsolute(name) && name !== '..' && !name.startsWith('..' + sep);
}

function endpointHostnames(line) {
  const names = new Set();
  for (const [candidate] of line.matchAll(new RegExp(HTTP_LITERAL.source, 'gi'))) {
    // Strip prose delimiters excluded from the supported hostname syntax.
    const literal = candidate.replace(/[),.;}]+$/u, '');
    if (Buffer.byteLength(literal) > MAX_URL_LITERAL_BYTES) continue;
    let host;
    try {
      host = new URL(literal).hostname;
    } catch {
      continue;
    }
    if (host.length > 253 || !/^(?:[a-z0-9.-]+|\[[a-f0-9:.]+\])$/iu.test(host)) continue;
    names.add(host);
    if (names.size > MAX_HOSTNAMES_PER_LINE) {
      return { hostnames: [...names].slice(0, MAX_HOSTNAMES_PER_LINE).sort(), truncated: true };
    }
  }
  return { hostnames: [...names].sort(), truncated: false };
}

async function inspect(rootPath, showHostnames) {
  const initial = await lstat(rootPath);
  if (!initial.isDirectory() || initial.isSymbolicLink()) throw new Error();
  const root = await realpath(rootPath);
  if (!(await lstat(join(root, 'SKILL.md'))).isFile()) throw new Error();

  const findings = [];
  let entries = 0;
  let bytes = 0;
  let limit = false;
  let stopped = false;
  const push = (code, severity, location) => {
    if (findings.length >= MAX_FINDINGS) {
      limit = true;
      stopped = true;
    } else findings.push({ code, severity, ...location });
  };
  function scan(text, location, script) {
    for (const [index, value] of text.split(/\r?\n/).entries()) {
      if (stopped) break;
      const line = index + 1;
      const site = { ...location, line };
      if (HTTP_LITERAL.test(value)) {
        const endpoint = showHostnames ? endpointHostnames(value) : null;
        if (endpoint?.truncated) limit = true;
        push('NETWORK_ENDPOINT_LITERAL', 'review',
          endpoint?.hostnames.length ? { ...site, hostnames: endpoint.hostnames } : site);
      }
      if (script && NETWORK_HINT.test(value)) push('NETWORK_API_REFERENCE', 'review', site);
      if (script && PROCESS_HINT.test(value)) push('PROCESS_API_REFERENCE', 'review', site);
      const instruction = value.trim().replace(/^(?:[-+*]|\d+[.)])\s+/, '');
      for (const { rule, match } of INSTRUCTION_RULES) {
        if (match.test(instruction)) push(rule, rule === 'INSTRUCTION_PROCESS_REQUEST' ? 'review' : 'high', site);
      }
    }
  }
  async function scanFile(path, location, script) {
    if (bytes >= MAX_SCAN_BYTES) {
      limit = true;
      stopped = true;
      return;
    }
    let file;
    try {
      if (await realpath(path) !== path) throw new Error();
      file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
      const stat = await file.stat();
      const max = Math.min(MAX_FILE_BYTES, MAX_SCAN_BYTES - bytes);
      if (!stat.isFile() || stat.size > max) throw new Error();
      const data = Buffer.alloc(max + 1);
      let length = 0;
      while (length < data.length) {
        const { bytesRead } = await file.read(data, length, data.length - length);
        if (!bytesRead) break;
        length += bytesRead;
      }
      bytes += Math.min(length, max);
      if (length > max) throw new Error();
      const sample = new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, length));
      if (sample.includes('\x00')) throw new Error();
      scan(sample, location, script);
    } catch {
      push('FILE_NOT_INSPECTED', 'review', location);
    } finally {
      await file?.close();
    }
  }

  async function walk(dir, depth) {
    const dirEntries = [];
    try {
      const directory = await opendir(dir);
      for await (const entry of directory) {
        if (entries >= MAX_ENTRIES) {
          limit = true;
          stopped = true;
          break;
        }
        entries += 1;
        dirEntries.push(entry.name);
      }
    } catch {
      limit = true;
      return;
    }
    dirEntries.sort();
    for (const name of dirEntries) {
      if (stopped) break;
      const path = join(dir, name);
      const relativePath = relative(root, path).split(sep).join('/');
      const location = safePath.test(relativePath) && relativePath.length <= 256 ? { path: relativePath } : {};
      let stat;
      try {
        stat = await lstat(path);
      } catch {
        push('FILE_NOT_INSPECTED', 'review', location);
        continue;
      }
      if (stat.isSymbolicLink()) {
        try {
          const target = await readlink(path);
          const escaping = !inside(root, resolve(dirname(path), target));
          push(escaping ? 'ESCAPING_SYMBOLIC_LINK' : 'SYMBOLIC_LINK_NOT_FOLLOWED', escaping ? 'high' : 'review', location);
        } catch {
          push('FILE_NOT_INSPECTED', 'review', location);
        }
        continue;
      }
      if (stat.isDirectory()) {
        if (depth >= MAX_DEPTH) {
          limit = true;
        } else {
          // A directory is opened only at its canonical location; link targets are never read.
          try {
            if (await realpath(path) !== path) throw new Error();
            await walk(path, depth + 1);
          } catch {
            push('FILE_NOT_INSPECTED', 'review', location);
          }
        }
        continue;
      }
      if (!stat.isFile()) {
        push('SPECIAL_FILE_NOT_INSPECTED', 'review', location);
        continue;
      }
      const script = relativePath.startsWith('scripts/');
      if (script && ((stat.mode & 0o111) !== 0 || SCRIPT.has(extname(name).toLowerCase()))) {
        push('BUNDLED_EXECUTABLE_FILE', 'review', location);
      }
      if (relativePath === 'SKILL.md' || script) {
        await scanFile(path, location, script);
      }
    }
  }
  await walk(root, 0);
  if (limit) findings.push({ code: 'AUDIT_COVERAGE_LIMIT', severity: 'review' });
  return { ruleSet: '1', findings };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    const showHostnames = args[0] === '--show-hostnames';
    const paths = showHostnames ? args.slice(1) : args;
    if (paths.length !== 1 || paths[0].startsWith('--')) throw new Error();
    const result = await inspect(paths[0], showHostnames);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_INPUT: expected one local skill directory with a regular SKILL.md');
    process.exitCode = 2;
  }
}
