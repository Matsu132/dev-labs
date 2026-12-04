const PROFILES = new Set(['0.3','0.4']);
const SERVER_TYPES = new Set(['node','python','binary','uv']);
const CONFIG_TYPES = new Set(['string','number','boolean','directory','file']);
const MAX_CONFIG_ROWS = 1000;
const MAX_LIST_ROWS = 10_000;
export const MAX_FILE_BYTES = 1_048_576;
const object = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const own = (value,key) => Object.hasOwn(value,key);
const text = value => typeof value === 'string' && value.trim().length > 0;

function listedPath(value) {
  if (!text(value) || value.length > 1024 || /[:\\\p{Cc}]/u.test(value)) return;
  const path = value.startsWith('./') ? value.slice(2) : value;
  const parts = path.split('/');
  if (parts.length > 32 || parts.some(piece => !piece || piece === '.' || piece === '..' || /[ .]$/.test(piece))) return;
  return path;
}

function maybeCredential(name) {
  const words = name.replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/);
  const joined = words.join(' ');
  return words.some(word => ['password','passphrase','token','credential','credentials','secret','apikey','privatekey'].includes(word)) ||
    /(?:^| )(?:api key|private key)(?: |$)/.test(joined);
}

export function checkBundle(manifest,list,{requireToolDescriptions = false, requireMcpConfigV212 = false} = {}) {
  const findings = [];
  const add = (code,path) => findings.push({code,path});
  const files = new Set();
  const validList = Array.isArray(list) && list.length <= MAX_LIST_ROWS;
  if (!validList) add('FILE_LIST_ARRAY','/files');
  else for (const [index,row] of list.entries()) {
    const path = listedPath(row);
    if (!path) add('FILE_LIST_PATH','/files/' + index);
    else files.add(path);
  }

  if (!object(manifest)) {
    add('MANIFEST_OBJECT','/manifest');
    return findings;
  }
  const profile = manifest.manifest_version ?? manifest.dxt_version;
  if (!PROFILES.has(profile) ||
      (own(manifest,'manifest_version') && own(manifest,'dxt_version') && manifest.manifest_version !== manifest.dxt_version)) {
    add('MANIFEST_VERSION','/manifest/manifest_version');
  }
  for (const field of ['name','version','description']) {
    if (!text(manifest[field])) add('MANIFEST_REQUIRED_TEXT','/manifest/' + field);
  }
  if (!object(manifest.author) || !text(manifest.author.name)) add('AUTHOR_NAME','/manifest/author/name');

  const known = new Map();
  const used = new Set();
  const configPath = '/manifest/user_config';
  let configAvailable = true;
  if (own(manifest,'user_config')) {
    if (!object(manifest.user_config) || Object.keys(manifest.user_config).length > MAX_CONFIG_ROWS) {
      configAvailable = false;
      add('USER_CONFIG_OBJECT',configPath);
    } else for (const [index,[name,value]] of Object.entries(manifest.user_config).entries()) {
      const path = configPath + '/' + index;
      known.set(name,path);
      if (!object(value)) { add('USER_CONFIG_ENTRY',path); continue; }
      if (!CONFIG_TYPES.has(value.type)) add('USER_CONFIG_TYPE',path + '/type');
      for (const field of ['title','description']) if (!text(value[field])) add('USER_CONFIG_REQUIRED_TEXT',path + '/' + field);
      if (own(value,'sensitive') && typeof value.sensitive !== 'boolean') add('USER_CONFIG_SENSITIVE_TYPE',path + '/sensitive');
      if (maybeCredential(name) && value.sensitive !== true) add('USER_CONFIG_SENSITIVE',path + '/sensitive');
    }
  }

  function reference(value,path) {
    if (typeof value !== 'string') { add('MCP_CONFIG_TEXT',path); return; }
    let missing = false;
    // Recognize references as opaque text. Do not substitute them or read defaults or process environment.
    for (const match of value.matchAll(/\$\{user_config\.([^{}\r\n]+)\}/g)) {
      const key = match[1];
      used.add(key);
      if (configAvailable && !known.has(key)) missing = true;
    }
    if (missing) add('USER_CONFIG_REFERENCE_UNDECLARED',path);
  }

  function config(value,path,commandRequired) {
    if (!object(value)) { add('MCP_CONFIG_OBJECT',path); return; }
    if (commandRequired || own(value,'command')) reference(value.command,path + '/command');
    if (own(value,'args')) {
      if (!Array.isArray(value.args) || value.args.length > MAX_CONFIG_ROWS) add('MCP_CONFIG_ARGS',path + '/args');
      else for (const [i,field] of value.args.entries()) reference(field,path + '/args/' + i);
    }
    if (own(value,'env')) {
      if (!object(value.env) || Object.keys(value.env).length > MAX_CONFIG_ROWS) add('MCP_CONFIG_ENV',path + '/env');
      else for (const [i,field] of Object.values(value.env).entries()) reference(field,path + '/env/' + i);
    }
  }

  const server = manifest.server;
  if (!object(server)) add('SERVER_OBJECT','/manifest/server');
  else {
    if (!SERVER_TYPES.has(server.type) || (server.type === 'uv' && profile !== '0.4')) add('SERVER_TYPE','/manifest/server/type');
    const name = listedPath(server.entry_point);
    if (!name) add('SERVER_ENTRY_PATH','/manifest/server/entry_point');
    else if (validList && !files.has(name)) add('SERVER_ENTRY_NOT_LISTED','/manifest/server/entry_point');
    const mcp = server.mcp_config;
    const mcpPath = '/manifest/server/mcp_config';
    // MCPB CLI v2.1.2 requires mcp_config for every type in manifest 0.4.
    const requiresConfig = server.type !== 'uv' || (profile === '0.4' && requireMcpConfigV212);
    if (requiresConfig || own(server,'mcp_config')) config(mcp,mcpPath,true);
    if (object(mcp) && own(mcp,'platform_overrides')) {
      const overrides = mcp.platform_overrides;
      const path = mcpPath + '/platform_overrides';
      if (!object(overrides) || Object.keys(overrides).length > MAX_CONFIG_ROWS) add('MCP_CONFIG_OVERRIDES',path);
      else for (const [i,value] of Object.values(overrides).entries()) config(value,path + '/' + i,false);
    }
  }
  for (const [key,path] of known) if (!used.has(key)) add('USER_CONFIG_UNUSED',path);

  if (own(manifest,'tools')) {
    if (!Array.isArray(manifest.tools) || manifest.tools.length > MAX_CONFIG_ROWS) add('TOOLS_ARRAY','/manifest/tools');
    else for (const [i,tool] of manifest.tools.entries()) {
      const path = '/manifest/tools/' + i;
      if (!object(tool)) { add('TOOL_OBJECT',path); continue; }
      if (!text(tool.name)) add('TOOL_NAME',path + '/name');
      if ((requireToolDescriptions || own(tool,'description')) && !text(tool.description)) add('TOOL_DESCRIPTION',path + '/description');
    }
  }
  return findings;
}
