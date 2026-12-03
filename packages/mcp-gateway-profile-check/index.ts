import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const maxBytes = 256 * 1024;
const maxServers = 32;
const maxTools = 512;
const identifier = /^[A-Za-z0-9_.-]{1,128}$/;
const fail = (code: string): never => { throw new Error(code); };
function record(value: unknown, code: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(code);
  return value as Record<string, unknown>;
}
function name(value: unknown, code: string): string {
  if (typeof value !== 'string' || !identifier.test(value) || /[^A-Za-z0-9_.-]/.test(value)) return fail(code);
  return value;
}
function names(value: unknown, code: string, catalog = false): Set<string> {
  if (!Array.isArray(value) || value.length > maxTools) return fail(code);
  const result = new Set<string>();
  for (const entry of value) {
    const id = name(catalog ? record(entry, code).name : entry, code);
    if (result.has(id)) return fail(code);
    result.add(id);
  }
  return result;
}
type Finding = {code: string; server: string; tool?: string; otherServer?: string};
export function check(profile: unknown, catalogs: unknown[]): Finding[] {
  const rows = record(profile, 'invalid-profile').servers;
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > maxServers) return fail('invalid-profile');
  if (catalogs.length < 1 || catalogs.length > maxServers) return fail('invalid-catalog');
  const inventory = new Map<string, Set<string>>();
  for (const value of catalogs) {
    const c = record(value, 'invalid-catalog');
    const server = name(c.server, 'invalid-catalog');
    if (inventory.has(server)) return fail('invalid-catalog');
    inventory.set(server, names(c.tools, 'invalid-catalog', true));
  }
  const declared = new Set<string>();
  const deniedByTool = new Map<string, string[]>();
  const exposedByTool = new Map<string, string[]>();
  const findings: Finding[] = [];
  function index(map: Map<string, string[]>, tool: string, server: string) {
    const servers = map.get(tool);
    if (servers) servers.push(server);
    else map.set(tool, [server]);
  }
  for (const row of rows) {
    const p = record(row, 'invalid-profile');
    const server = name(p.server, 'invalid-profile');
    if (declared.has(server) || (p.default !== 'allow' && p.default !== 'deny')) return fail('invalid-profile');
    declared.add(server);
    const allow = names(p.allow, 'invalid-profile');
    const deny = names(p.deny, 'invalid-profile');
    for (const tool of deny) index(deniedByTool, tool, server);
    const tools = inventory.get(server);
    if (!tools) {
      findings.push({code: 'unknown-profile-server', server});
      continue;
    }
    for (const tool of allow) if (!tools.has(tool)) findings.push({code: 'allow-tool-missing', server, tool});
    for (const tool of tools) {
      if (deny.has(tool)) {
        if (p.default === 'allow' || allow.has(tool)) findings.push({code: 'allow-deny-contradiction', server, tool});
      } else if (p.default === 'allow' || allow.has(tool)) {
        index(exposedByTool, tool, server);
      }
    }
  }
  for (const [tool, servers] of deniedByTool) {
    for (const server of servers) {
      const otherServer = exposedByTool.get(tool)?.find((candidate) => candidate !== server);
      if (otherServer) findings.push({code: 'denied-tool-exposed-elsewhere', server, tool, otherServer});
    }
  }
  return findings;
}

async function read(path: string): Promise<unknown> {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    if (!(await file.stat()).isFile()) return fail('invalid-file');
    const bytes = Buffer.alloc(maxBytes + 1);
    let size = 0;
    while (size < bytes.length) {
      const {bytesRead} = await file.read(bytes, size, bytes.length - size, null);
      if (!bytesRead) break;
      size += bytesRead;
    }
    if (size > maxBytes) return fail('invalid-file');
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, size)));
  } finally { await file.close(); }
}

if (import.meta.main) {
  const [profile, ...catalogs] = process.argv.slice(2);
  let inputs: unknown[] = [];
  try {
    if (!profile || catalogs.length < 1 || catalogs.length > maxServers) fail('usage');
    try { for (const path of [profile, ...catalogs]) inputs.push(await read(path)); }
    catch { fail('invalid-file'); }
    const findings = check(inputs[0], inputs.slice(1));
    console.log(JSON.stringify({findings}));
    process.exitCode = findings.length ? 1 : 0;
  } catch (error) {
    const code = error instanceof Error && ['usage', 'invalid-file', 'invalid-profile', 'invalid-catalog'].includes(error.message) ? error.message : 'invalid-input';
    console.log(JSON.stringify({code}));
    process.exitCode = 2;
  }
}
