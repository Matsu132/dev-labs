const platforms = ['win32','darwin','linux'];
const types = ['node','python','binary','uv'];
const anchor = '$' + '{__dirname}/';
const own = (o,k) => Object.hasOwn(o,k);
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const string = s => typeof s === 'string' && s.length > 0 && s.length <= 1024 && !/[\p{Cc}]/u.test(s);
const relative = s => string(s) && !/[\\:*?]/.test(s) && s.split('/').every(x => x && x !== '.' && x !== '..');
const boundedArgs = x => Array.isArray(x) && x.length <= 256 && x.every(s => typeof s === 'string' && s.length <= 1024 && !/[\p{Cc}]/u.test(s));

function selectConfig(base,override) {
  const keys = ['command','args','env'];
  if (override !== undefined && (!object(override) || Object.keys(override).some(k => !keys.includes(k)))) return;
  const from = k => override !== undefined && own(override,k) ? 'override' : 'base';
  const get = k => from(k) === 'override' ? override[k] : base[k];
  const command = get('command'), args = get('args');
  if (!string(command) || (args !== undefined && !boundedArgs(args))) return;
  return {command,args:args ?? [],commandSource:from('command'),argsSource:from('args')};
}

function declaredPath(value,isCommand,binary) {
  if (value.startsWith(anchor)) {
    const literal = value.slice(anchor.length);
    if (literal.includes('${')) return {code:'PLACEHOLDER_UNCONFIRMED'};
    return relative(literal) ? {path:literal} : {code:'UNSUPPORTED_PATH_TOKEN'};
  }
  if (value.includes('${')) return {code:'PLACEHOLDER_UNCONFIRMED'};
  if (!value || !isCommand && value.startsWith('-')) return {};
  const literal = value.startsWith('./') ? value.slice(2) : value;
  if (!isCommand && /^(?:[a-zA-Z][a-zA-Z\d+.-]*:|\/)/.test(literal)) return {};
  if (!value.startsWith('./') && !literal.includes('/') && !literal.includes('\\')) {
    if (!isCommand) return {};
    if (!binary) return {code:'EXTERNAL_COMMAND_UNCHECKED'};
  }
  return relative(literal) ? {path:literal} : {code:'UNSUPPORTED_PATH_TOKEN'};
}

export function compareLaunchMetadata(manifestText,inventoryText,matrixText) {
  const m=decodeJson(manifestText,'manifest'), i=decodeJson(inventoryText,'inventory'), x=decodeJson(matrixText,'matrix');
  for (const input of [m,i,x]) if (input.code) return input;
  if (!object(m.value) || !['0.3','0.4'].includes(m.value.manifest_version ?? m.value.dxt_version)
    || !object(m.value.server) || !types.includes(m.value.server.type)) return {code:'INVALID_MCPB_PROFILE'};
  const server=m.value.server, base=server.mcp_config;
  if (server.type === 'uv' && (m.value.manifest_version ?? m.value.dxt_version) !== '0.4') return {code:'INVALID_MCPB_PROFILE'};
  const hostManaged = base === undefined && server.type === 'uv' && (m.value.manifest_version ?? m.value.dxt_version) === '0.4';
  if (!hostManaged && (!object(base) || (own(base,'platform_overrides') && !object(base.platform_overrides)))) return {code:'INVALID_BASE_CONFIG'};
  const rows=x.value?.platforms;
  if (!object(x.value) || Object.keys(x.value).some(k=>k!=='platforms') || !Array.isArray(rows) || !rows.length
    || rows.length>platforms.length || rows.some(k=>!platforms.includes(k)) || new Set(rows).size!==rows.length) return {code:'INVALID_OS_MATRIX'};
  if (!Array.isArray(i.value) || i.value.length>8192) return {code:'INVALID_INVENTORY'};
  const files=new Set();
  for (const [index,path] of i.value.entries()) {
    if (!relative(path) || files.has(path)) return {code:'INVALID_INVENTORY_PATH',index};
    files.add(path);
  }
  if (hostManaged) return {outcomes:[],findings:[{code:'HOST_MANAGED_LAUNCH_UNCHECKED'}]};
  const outcomes=[],findings=[];
  for (const [osIndex,os] of rows.entries()) {
    const overrides=base.platform_overrides;
    const override=overrides && own(overrides,os) ? overrides[os] : undefined;
    const c=selectConfig(base,override);
    if (!c) {
      findings.push({code:override!==undefined?'UNSUPPORTED_PLATFORM_OVERRIDE':'INVALID_EFFECTIVE_BASE',osIndex});
      continue;
    }
    outcomes.push({osIndex,mode:override===undefined?'base-fallback':'override',commandSource:c.commandSource,argsSource:c.argsSource});
    for (const [tokenIndex,value] of [c.command,...c.args].entries()) {
      const isCommand=tokenIndex===0, binary=server.type==='binary';
      const token={osIndex,field:isCommand?'command':'args',...(isCommand?{}:{argIndex:tokenIndex-1})};
      const resolved=declaredPath(value,isCommand,binary);
      if (resolved.code === 'EXTERNAL_COMMAND_UNCHECKED') {
        // Bare non-binary runtime launchers are outside bundle parity. Report
        // that status separately instead of failing every Node/Python bundle.
        outcomes.at(-1).externalCommandUnchecked=true;
        continue;
      }
      if (resolved.code) {findings.push({code:resolved.code,...token});continue;}
      if (!resolved.path) continue;
      if (binary && isCommand && os==='win32' && !/\.exe$/i.test(resolved.path)) {
        findings.push({code:'WINDOWS_SUFFIX_UNCONFIRMED',...token});
      } else if (!files.has(resolved.path)) {
        findings.push({code:'BUNDLE_TARGET_MISSING',...token});
      }
    }
  }
  return {outcomes,findings};
}

function decodeJson(text, input) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return {code: 'INVALID_JSON', input};
  }
  // The main parser validates syntax; the lexical pass checks object keys before
  // last-value normalization could hide duplicate markers (including escapes).
  const lexemes = /"(?:[^"\\]|\\.)*"|[{}\[\]:]/g;
  const frames = [];
  for (const token of text.matchAll(lexemes)) {
    const t = token[0];
    if (t === '{' || t === '[') {
      frames.push(t === '{' ? new Set() : null);
      if (frames.length > 64) return {code: 'JSON_NESTING_LIMIT', input};
    } else if (t === '}' || t === ']') {
      frames.pop();
    } else if (t[0] === '"' && frames.at(-1)) {
      let at = token.index + t.length;
      while (at < text.length && /[ \t\r\n]/.test(text[at])) at++;
      if (text[at] === ':') {
        const key = JSON.parse(t);
        const keys = frames.at(-1);
        if (keys.has(key)) return {code: 'DUPLICATE_JSON_PROPERTY', input};
        keys.add(key);
      }
    }
  }
  return {value};
}
