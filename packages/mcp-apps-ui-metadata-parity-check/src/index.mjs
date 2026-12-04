const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const own = (o,k) => Object.hasOwn(o,k);
const scalar = (x, cap) => typeof x==='string' && x.length>0 && x.length<=cap && x.trim()===x && !/[\p{Cc}]/u.test(x);
const uri = x => scalar(x,1024) && /^ui:\/\/[^/\s?#]+(?:\/[^\s]*)?$/.test(x);
const audiences = ['model','app'];

function profile(tool) {
  if (own(tool,'_meta') && !object(tool._meta)) return {code:'INVALID_TOOL_METADATA'};
  const meta = tool._meta ?? {};
  const legacy = own(meta,'ui/resourceUri');
  const nested = own(meta,'ui');
  const ui = nested ? meta.ui : {};
  if (!object(ui)) return {code:'INVALID_UI_METADATA'};
  const canonical = own(ui,'resourceUri');
  const flatUri = legacy ? meta['ui/resourceUri'] : undefined;
  const nestedUri = canonical ? ui.resourceUri : undefined;
  if (legacy && !uri(flatUri) || canonical && !uri(nestedUri)) return {code:'INVALID_RESOURCE_URI'};
  if (legacy && canonical && flatUri !== nestedUri) return {code:'CONFLICTING_RESOURCE_URI_KEYS'};
  if (own(meta,'ui/visibility')) return {code:'UNSUPPORTED_FLAT_VISIBILITY'};
  const visibility = own(ui,'visibility') ? ui.visibility : audiences;
  if (!Array.isArray(visibility) || visibility.length>2 || !visibility.every(x=>audiences.includes(x))
    || new Set(visibility).size!==visibility.length) return {code:'INVALID_VISIBILITY'};
  return {hasUi:nested||legacy,legacy,canonical,resource:nestedUri??flatUri??null,view:audiences.filter(x=>visibility.includes(x))};
}

function tools(data,side,findings) {
  if (!object(data) || !Array.isArray(data.tools) || data.tools.length>512) return {code:'INVALID_CATALOG',side};
  const map = new Map();
  for (const [index,tool] of data.tools.entries()) {
    if (!object(tool) || !scalar(tool.name,256)) return {code:'INVALID_TOOL',side,index};
    const previous = map.get(tool.name);
    if (previous) {
      findings.push({code:'DUPLICATE_TOOL_NAME',side,index,firstIndex:previous.index});
      previous.ambiguous = true;
      continue;
    }
    const normal = profile(tool);
    if (normal.code) findings.push({code:normal.code,side,index});
    map.set(tool.name,{index,normal});
  }
  return {map};
}

export function compareUiMetadata(beforeText,afterText) {
  const b = decodeJson(beforeText,'before'), a = decodeJson(afterText,'after');
  if (b.code) return b;
  if (a.code) return a;
  const findings = [], outcomes = [];
  const before = tools(b.value,'before',findings), after = tools(a.value,'after',findings);
  if (before.code) return before;
  if (after.code) return after;
  const keys = new Set([...before.map.keys(),...after.map.keys()]);
  for (const key of keys) {
    const prev = before.map.get(key), next = after.map.get(key);
    const beforeIndex = prev?.index, afterIndex = next?.index;
    if (prev?.ambiguous || next?.ambiguous || prev?.normal.code || next?.normal.code) {
      outcomes.push({state:'unconfirmed',beforeIndex,afterIndex});
      continue;
    }
    if (!prev?.normal.hasUi && !next?.normal.hasUi) continue;
    if (next?.normal.legacy) findings.push({code:'DEPRECATED_RESOURCE_URI_REMAINS',afterIndex});
    if (!prev || !next) {
      findings.push({code:prev?'UI_TOOL_REMOVED':'UI_TOOL_ADDED',beforeIndex,afterIndex});
      outcomes.push({state:prev?'removed':'added',beforeIndex,afterIndex});
      continue;
    }
    const viewChanged = prev.normal.view.join(',')!==next.normal.view.join(',');
    const resourceChanged = prev.normal.resource!==next.normal.resource;
    if (viewChanged) findings.push({code:'AUDIENCE_CHANGED',beforeIndex,afterIndex});
    if (resourceChanged) findings.push({code:'RESOURCE_URI_CHANGED',beforeIndex,afterIndex});
    const state = viewChanged || resourceChanged ? 'changed'
      : prev.normal.legacy && !next.normal.legacy && next.normal.canonical ? 'representation-only' : 'unchanged';
    outcomes.push({state,beforeIndex,afterIndex});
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
