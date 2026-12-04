const own = (o,k) => Object.hasOwn(o,k);
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const bounded = (o, n) => Array.isArray(o) && o.length <= n;
const condition = s => typeof s === 'string' && /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,63}$/.test(s) && !/^\d+$/.test(s);
const relative = s => typeof s === 'string' && s.length <= 512 && !/[\\:%?*#\p{Cc}]/u.test(s)
  && s.split('/').every(x => x && x !== '.' && x !== '..' && x.toLowerCase() !== 'node_modules');
const subpath = s => s === '.' || typeof s === 'string' && s.startsWith('./') && relative(s.slice(2));

function selectSubpath(exports, key) {
  if (!object(exports)) return key === '.' ? {target:exports} : {code:'SUBPATH_NOT_EXPORTED'};
  const keys = Object.keys(exports);
  const paths = keys.filter(k => k.startsWith('.'));
  if (paths.length === 0) return key === '.' ? {target:exports} : {code:'SUBPATH_NOT_EXPORTED'};
  if (keys.length !== paths.length || paths.some(k => !subpath(k) && !k.includes('*'))) return {code:'UNSUPPORTED_EXPORT_MAP'};
  if (own(exports,key)) return {target:exports[key]};
  return {code:paths.some(k => k.includes('*')) ? 'UNSUPPORTED_SUBPATH_PATTERN' : 'SUBPATH_NOT_EXPORTED'};
}

function resolve(target, enabled, depth = 0) {
  if (depth > 16 || Array.isArray(target)) return {code:'UNSUPPORTED_EXPORT_TARGET'};
  if (target === null) return {code:'EXPORT_BLOCKED'};
  if (typeof target === 'string') {
    return target.startsWith('./') && relative(target.slice(2))
      ? {path:target.slice(2)} : {code:'UNSUPPORTED_EXPORT_TARGET'};
  }
  if (!object(target)) return {code:'UNSUPPORTED_EXPORT_TARGET'};
  const keys = Object.keys(target);
  if (keys.length > 128 || keys.some(k => !condition(k))) return {code:'UNSUPPORTED_EXPORT_TARGET'};
  for (const [i,k] of keys.entries()) {
    if (k !== 'default' && !enabled.has(k)) continue;
    const result = resolve(target[k],enabled,depth + 1);
    if (result.code === 'NO_MATCHING_CONDITION') continue; // Nested conditions can yield no match.
    if (k === 'default' && keys.slice(i+1).some(x => enabled.has(x))) result.defaultPrecedesEnabled = true;
    return result;
  }
  return {code:'NO_MATCHING_CONDITION'};
}

export function checkExports(manifestText, reportText, casesText) {
  const m = decodeJson(manifestText,'manifest');
  const r = decodeJson(reportText,'pack');
  const c = decodeJson(casesText,'cases');
  for (const x of [m,r,c]) if (x.code) return x;
  if (!object(m.value) || !own(m.value,'exports')) return {code:'EXPORTS_REQUIRED'};
  if (!Array.isArray(r.value) || r.value.length !== 1 || !object(r.value[0]) || !bounded(r.value[0].files,4096)) {
    return {code:'INVALID_PACK_SHAPE'};
  }
  if (!bounded(c.value,256) || !c.value.length) return {code:'INVALID_CASES'};
  const paths = new Set();
  for (const [index,row] of r.value[0].files.entries()) {
    // Other legal npm paths can be present even if they are outside this
    // checker's selected export-target subset; they never become targets.
    if (!object(row) || typeof row.path !== 'string' || !row.path || row.path.length > 512 || /[\p{Cc}]/u.test(row.path)) {
      return {code:'INVALID_PACK_ROW',index};
    }
    paths.add(row.path);
  }
  const results = [];
  let issues = 0;
  for (const [index,row] of c.value.entries()) {
    if (!object(row) || !subpath(row.subpath) || !bounded(row.conditions,32) || !row.conditions.every(condition)
      || new Set(row.conditions).size !== row.conditions.length
      || row.conditions.includes('import') && row.conditions.includes('require')) return {code:'INVALID_CASE',index};
    const selection = selectSubpath(m.value.exports,row.subpath);
    const outcome = selection.code ? selection : resolve(selection.target,new Set(row.conditions));
    const code = outcome.code ?? (paths.has(outcome.path) ? 'PACKED_TARGET_PRESENT' : 'PACKED_TARGET_MISSING');
    if (code !== 'PACKED_TARGET_PRESENT' || outcome.defaultPrecedesEnabled) issues++;
    results.push(outcome.defaultPrecedesEnabled ? {index,code,notice:'DEFAULT_PRECEDES_ENABLED_CONDITION'} : {index,code});
  }
  return {results,issues};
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
