import {closeSync, constants, fstatSync, lstatSync, openSync, readSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';

export const MAX_MANIFEST_BYTES = 262_144;
const MAX_ENTRIES = 100;
const MAX_COMPONENT_PATH = 1024;
const MAX_PATH_DEPTH = 32;
const object = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const has = (value, key) => Object.hasOwn(value,key);
const text = value => typeof value === 'string' && value.trim().length > 0;
const validName = value => text(value) && !/[\s@:/\\\p{Cc}\p{Bidi_Control}]/u.test(value);

function info(path) {
  try { return {stat:lstatSync(path)}; }
  catch (error) { return {status:error?.code === 'ENOENT' || error?.code === 'ENOTDIR' ? 'MISSING' : 'UNREADABLE'}; }
}

function resolveRelative(root, value, kind, allowRoot = false) {
  if (!text(value) || value.length > MAX_COMPONENT_PATH) return {status:'FORMAT'};
  if (value.split('/').includes('..') || /^(?:[A-Za-z]:|[\\/])/.test(value) || value.includes('\\')) return {status:'ESCAPE'};
  if ((allowRoot && value === '.') || (value === './' && kind !== 'file')) return {path:root,kind:'directory'};
  if (!value.startsWith('./') || /[:\p{Cc}]/u.test(value)) return {status:'FORMAT'};
  const pieces = value.slice(2).replace(/\/$/,'').split('/');
  if (pieces.length > MAX_PATH_DEPTH || pieces.some(piece => !piece || /[ .]$/.test(piece))) return {status:'FORMAT'};
  let path = root;
  for (let i=0; i<pieces.length; i++) {
    path = join(path,pieces[i]);
    const result = info(path);
    if (result.status) return result;
    const stat = result.stat;
    if (stat.isSymbolicLink()) return {status:'SYMLINK'};
    if (i < pieces.length-1) {
      if (!stat.isDirectory()) return {status:'TYPE'};
    } else {
      const actual = stat.isDirectory() ? 'directory' : stat.isFile() ? 'file' : 'special';
      if (actual === 'special' || (kind !== 'either' && kind !== actual)) return {status:'TYPE'};
      return {path,kind:actual};
    }
  }
  return {status:'FORMAT'};
}

function manifest(root, name) {
  const result = resolveRelative(root,'./.claude-plugin/' + name,'file');
  if (result.status) return result;
  let descriptor;
  try {
    descriptor = openSync(result.path,constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    if (!fstatSync(descriptor).isFile()) return {status:'TYPE'};
    const buffer = Buffer.alloc(MAX_MANIFEST_BYTES + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const n = readSync(descriptor,buffer,bytes,buffer.length-bytes,null);
      if (n === 0) break;
      bytes += n;
    }
    if (bytes > MAX_MANIFEST_BYTES) return {status:'TOO_LARGE'};
    try {
      const value = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,bytes)));
      return object(value) ? {value} : {status:'INVALID'};
    } catch { return {status:'INVALID'}; }
  } catch { return {status:'UNREADABLE'}; }
  finally { if (descriptor !== undefined) closeSync(descriptor); }
}

const componentRules = {
  skills:{kind:'directory',root:true},
  commands:{kind:'either',extensions:['.md']},
  agents:{kind:'file',extensions:['.md']},
  hooks:{kind:'file',extensions:['.json'],inline:true},
  mcpServers:{kind:'file',extensions:['.json','.mcpb','.dxt'],inline:true,remoteBundles:true},
};

const strictConflictFields = new Set(['commands','agents','skills','hooks','outputStyles','themes']);

function remoteBundleUrl(value) {
  if (!/^https:\/\/[^/?#]+/i.test(value) || /\s|\\|%(?![A-Fa-f0-9]{2})/.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value); // Parse metadata only; no DNS, fetching, extraction or execution.
  return url.protocol === 'https:' && url.hostname.length > 0 &&
    (url.pathname.endsWith('.mcpb') || url.pathname.endsWith('.dxt'));
}

function component(value, path, rule, root, add) {
  if (rule.inline && object(value)) return; // Do not inspect or execute inline commands/hook bodies.
  if (rule.remoteBundles && typeof value === 'string' && /^https:/i.test(value)) {
    if (!remoteBundleUrl(value)) add('MCP_BUNDLE_URL',path);
    return;
  }
  const result = resolveRelative(root,value,rule.kind,rule.root);
  if (result.status) { add('COMPONENT_PATH_' + result.status,path); return; }
  if (result.kind === 'file' && rule.extensions && !rule.extensions.includes(extname(result.path))) add('COMPONENT_FILE_EXTENSION',path);
}

function components(value, root, prefix, add, {strictConflict = false, manifestless = false} = {}) {
  for (const [key,rule] of Object.entries(componentRules)) {
    if (!has(value,key) || (strictConflict && strictConflictFields.has(key))) continue;
    const entry = value[key];
    const path = prefix + '/' + key;
    if (manifestless && key === 'hooks') {
      if (!object(entry)) add('MARKETPLACE_HOOKS_INLINE_OBJECT',path);
      continue; // Inline metadata only: never inspect hook bodies or open files.
    }
    if (key === 'commands' && object(entry)) {
      const rows = Object.values(entry);
      if (rows.length > MAX_ENTRIES) { add('COMPONENT_LIMIT',path); continue; }
      for (const [i,row] of rows.entries()) {
        const rowPath = path + '/' + i;
        if (!object(row) || (has(row,'source') === has(row,'content'))) { add('COMMAND_ENTRY_SHAPE',rowPath); continue; }
        if (has(row,'source')) component(row.source,rowPath + '/source',{kind:'file',extensions:['.md']},root,add);
        else if (typeof row.content !== 'string') add('COMMAND_ENTRY_SHAPE',rowPath + '/content');
      }
    } else if (Array.isArray(entry)) {
      if (entry.length > MAX_ENTRIES) { add('COMPONENT_LIMIT',path); continue; }
      for (const [i,row] of entry.entries()) component(row,path + '/' + i,rule,root,add);
    } else component(entry,path,rule,root,add);
  }
}

export function checkPlugin(pluginRoot, {marketplaceRoot,repoProfile = false} = {}) {
  const findings = [];
  const add = (code,path) => findings.push({code,path});
  function rootDirectory(input,path) {
    const root = resolve(input);
    const r = info(root);
    if (!r.stat?.isDirectory() || r.stat.isSymbolicLink()) { add('ROOT_DIRECTORY',path); return; }
    return root;
  }
  function plugin(root, path, expectedName, optional = false) {
    const result = manifest(root,'plugin.json');
    if (result.status) {
      if (!(optional && result.status === 'MISSING')) add('PLUGIN_MANIFEST_' + result.status,path);
      return result.status === 'MISSING' ? false : undefined;
    }
    const value = result.value;
    if (!validName(value.name)) add('PLUGIN_NAME',path + '/name');
    else {
      if (repoProfile && value.name !== basename(root)) add('PLUGIN_NAME_DIRECTORY',path + '/name');
      if (expectedName !== undefined && value.name !== expectedName) add('MARKETPLACE_PLUGIN_NAME',path + '/name');
    }
    if (has(value,'version')) {
      if (!text(value.version)) add('PLUGIN_VERSION',path + '/version');
    } else if (repoProfile) add('PLUGIN_VERSION_REQUIRED',path + '/version');
    components(value,root,path,add);
    return true;
  }

  const root = rootDirectory(pluginRoot,'/plugin');
  if (root) plugin(root,'/plugin');
  if (marketplaceRoot === undefined) return findings;
  const market = rootDirectory(marketplaceRoot,'/marketplace');
  if (!market) return findings;
  const result = manifest(market,'marketplace.json');
  if (result.status) { add('MARKETPLACE_MANIFEST_' + result.status,'/marketplace'); return findings; }
  const value = result.value;
  if (!validName(value.name)) add('MARKETPLACE_NAME','/marketplace/name');
  if (!object(value.owner) || !text(value.owner.name)) add('MARKETPLACE_OWNER_NAME','/marketplace/owner/name');
  if (!Array.isArray(value.plugins) || value.plugins.length > MAX_ENTRIES) {
    add('MARKETPLACE_PLUGINS_ARRAY','/marketplace/plugins');
    return findings;
  }
  for (const [i,entry] of value.plugins.entries()) {
    const path = '/marketplace/plugins/' + i;
    if (!object(entry)) { add('MARKETPLACE_ENTRY_OBJECT',path); continue; }
    const named = validName(entry.name);
    if (!named) add('MARKETPLACE_ENTRY_NAME',path + '/name');
    if (object(entry.source)) continue; // A structured remote source is outside this local check.
    const resolved = resolveRelative(market,entry.source,'directory',true);
    if (resolved.status) { add('MARKETPLACE_SOURCE_' + resolved.status,path + '/source'); continue; }
    const hasManifest = plugin(resolved.path,path + '/manifest',named ? entry.name : undefined,!repoProfile);
    const strictConflict = hasManifest === true && entry.strict === false;
    if (strictConflict) {
      for (const key of strictConflictFields) {
        if (has(entry,key)) add('MARKETPLACE_MANIFEST_CONFLICT',path + '/' + key);
      }
    }
    components(entry,resolved.path,path,add,{strictConflict,manifestless:hasManifest === false});
  }
  return findings;
}
