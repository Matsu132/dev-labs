const own = (o, k) => Object.hasOwn(o, k);
const record = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const label = 'io.modelcontextprotocol.server.name';
const supported = new Set(['npm', 'pypi', 'oci']);
const serverName = v => typeof v === 'string' && v.length <= 256 && /^[A-Za-z0-9][A-Za-z0-9.-]*\/[A-Za-z0-9][A-Za-z0-9._-]*[A-Za-z0-9]$/.test(v);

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

function pypiValues(text) {
  const values = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const plain = /^mcp-name:[ \t]+(\S+)$/.exec(line);
    const comment = /^<!--[ \t]*mcp-name:[ \t]+(\S+?)[ \t]*-->$/.exec(line);
    if (plain || comment) values.push((plain ?? comment)[1]);
    else if (/^(?:<!--[ \t]*)?mcp-name:/.test(line)) values.push(null);
  }
  return values;
}

export function checkNameMarker(kind, serverText, metadataText) {
  if (!supported.has(kind)) return {code: 'UNSUPPORTED_PACKAGE_TYPE'};
  const server = decodeJson(serverText, 'manifest');
  if (server.code) return server;
  if (!record(server.value) || !serverName(server.value.name) || !Array.isArray(server.value.packages)) return {code: 'INVALID_MANIFEST'};
  if (!server.value.packages.some(p => record(p) && p.registryType === kind)) return {code: 'PACKAGE_TYPE_NOT_DECLARED'};

  let markers = [];
  if (kind === 'pypi') {
    markers = pypiValues(metadataText);
  } else {
    const metadata = decodeJson(metadataText, 'metadata');
    if (metadata.code) return metadata;
    if (!record(metadata.value)) return {code: 'INVALID_METADATA'};
    if (kind === 'npm') {
      if (own(metadata.value, 'mcpName')) markers = [metadata.value.mcpName];
    } else {
      const config = metadata.value.config;
      if (!record(config) || (own(config, 'Labels') && config.Labels !== null && !record(config.Labels))) return {code: 'INVALID_OCI_CONFIG'};
      if (record(config.Labels) && own(config.Labels, label)) markers = [config.Labels[label]];
    }
  }
  if (!markers.length) return {findings: [{code: 'NAME_MARKER_MISSING'}]};
  if (markers.length > 1) return {findings: [{code: 'DUPLICATE_NAME_MARKER', count: markers.length}]};
  if (!serverName(markers[0])) return {findings: [{code: 'INVALID_NAME_MARKER'}]};
  if (markers[0] !== server.value.name) return {findings: [{code: 'NAME_MARKER_MISMATCH'}]};
  return {findings: []};
}
