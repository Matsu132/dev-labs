const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const relative = s => typeof s === 'string' && s.length > 0 && s.length <= 1024 && !/[\\:\p{Cc}]/u.test(s)
  && s.split('/').every(x => x && x !== '.' && x !== '..');
const metadataPath = p => relative(p) && /^[^/]+\.dist-info\/METADATA$/.test(p);

function readHeaders(source) {
  const lines = source.split(/\r?\n/);
  const versions = [], licenses = [];
  let previous;
  for (const [i,line] of lines.entries()) {
    const number = i + 1;
    if (number > 4096 || line.length > 2048) return {code:'METADATA_HEADER_LIMIT'};
    if (!line) break;
    if (/^[ \t]/.test(line)) {
      if (!previous) return {code:'INVALID_METADATA_HEADER',line:number};
      // The checker handles each selected field as one literal physical line.
      if (previous === 'metadata-version' || previous === 'license-file') return {code:'UNSUPPORTED_FOLDED_HEADER',line:number};
      continue;
    }
    const match = /^([!-9;-~]+):[ \t]*(.*)$/.exec(line);
    if (!match) return {code:'INVALID_METADATA_HEADER',line:number};
    previous = match[1].toLowerCase();
    const entry = {value:previous === 'license-file' ? match[2] : match[2].replace(/[ \t]+$/,''),line:number};
    if (previous === 'metadata-version') versions.push(entry);
    if (previous === 'license-file') licenses.push(entry);
  }
  if (versions.length !== 1) return {code:versions.length ? 'DUPLICATE_METADATA_VERSION' : 'METADATA_VERSION_MISSING'};
  const version = /^(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})$/.exec(versions[0].value);
  if (!version || Number(version[1]) < 1) return {code:'INVALID_METADATA_VERSION'};
  if (Number(version[1]) > 2) return {code:'UNSUPPORTED_METADATA_MAJOR'};
  return {major:Number(version[1]),minor:Number(version[2]),licenses};
}

function inventory(encoded) {
  const parsed = decodeJson(encoded,'inventory');
  if (parsed.code) return parsed;
  const x = parsed.value;
  if (!object(x) || !metadataPath(x.metadataPath) || !Array.isArray(x.members) || x.members.length > 8192) return {code:'INVALID_INVENTORY'};
  const members = new Map();
  for (const [index,row] of x.members.entries()) {
    if (!object(row) || !['file','directory','symlink'].includes(row.kind)) return {code:'INVALID_MEMBER',index};
    // Explicit directory entries may end in a slash; files and links may not.
    const path = row.kind === 'directory' && typeof row.path === 'string' ? row.path.replace(/\/$/,'') : row.path;
    if (!relative(path)) return {code:'INVALID_MEMBER',index};
    const entries = members.get(path) ?? [];
    entries.push({index,kind:row.kind});
    members.set(path,entries);
  }
  const meta = members.get(x.metadataPath) ?? [];
  if (meta.length !== 1 || meta[0].kind !== 'file') return {code:'METADATA_MEMBER_UNCONFIRMED'};
  return {parent:x.metadataPath.slice(0,-'METADATA'.length),members};
}

export function checkLicenseFiles(metadata, savedInventory) {
  const headers = readHeaders(metadata);
  if (headers.code) return headers;
  const data = inventory(savedInventory);
  if (data.code) return data;
  if (headers.major < 2 || headers.major === 2 && headers.minor < 4) {
    return {state:'not-applicable',reason:'LEGACY_METADATA_VERSION',findings:[]};
  }
  if (!headers.licenses.length) return {state:'not-applicable',reason:'NO_LICENSE_FILE_DECLARATIONS',findings:[]};
  const seen = new Map(), findings = [];
  for (const {value,line} of headers.licenses) {
    if (!relative(value)) {
      findings.push({code:'INVALID_LICENSE_FILE_PATH',line});
      continue;
    }
    if (seen.has(value)) {
      findings.push({code:'DUPLICATE_LICENSE_FILE_DECLARATION',line,firstLine:seen.get(value)});
      continue;
    }
    seen.set(value,line);
    const rows = data.members.get(data.parent+'licenses/'+value) ?? [];
    if (!rows.length) findings.push({code:'LICENSE_FILE_MISSING',line});
    else if (rows.length > 1) findings.push({code:'LICENSE_FILE_MEMBER_DUPLICATE',line,firstIndex:rows[0].index,duplicateIndex:rows[1].index});
    else if (rows[0].kind !== 'file') findings.push({code:'LICENSE_FILE_MEMBER_NOT_REGULAR',line,index:rows[0].index});
  }
  return {state:findings.length ? 'findings' : 'matched',declarationsChecked:seen.size,findings};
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
