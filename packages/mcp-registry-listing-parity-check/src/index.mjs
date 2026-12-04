const OFFICIAL = 'io.modelcontextprotocol.registry/official';
const LIMIT = 256;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = (x, cap = 1024) => typeof x === 'string' && x.length > 0 && x.length <= cap && x.trim() === x && !/[\p{Cc}]/u.test(x);
const readList = x => x === undefined ? [] : Array.isArray(x) && x.length <= LIMIT ? x : undefined;
const identity = x => record(x) && text(x.name, 256) && text(x.version, 256);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function optionalText(x) { return x === undefined || text(x); }

// Do not project query strings, fragments, user information or any header
// values. URL templates are outside this narrow comparison.
function location(x, {allowHttp = false} = {}) {
  if (!text(x) || !(x.startsWith('https://') || allowHttp && x.startsWith('http://')) || /[{}]/.test(x)) return;
  try {
    const url = new URL(x);
    if (!url.username && !url.password) return x.split(/[?#]/, 1)[0];
  } catch {
    // The caller reports fixed redacted evidence codes.
  }
}

function inputNames(value, header = false) {
  const rows = readList(value);
  if (!rows) return;
  const names = new Set();
  for (const row of rows) {
    if (!record(row) || !text(row.name, 256) || (row.isRequired !== undefined && typeof row.isRequired !== 'boolean')) return;
    if (row.isRequired === true) names.add(header ? row.name.toLowerCase() : row.name);
  }
  return [...names].sort();
}

function projection(server) {
  if (!text(server.description, 4096)) return;
  const packages = readList(server.packages), remotes = readList(server.remotes);
  if (!packages || !remotes || !packages.length && !remotes.length) return;
  const entries = new Map();
  function add(key, type, endpoint, env, headers) {
    if (!text(type, 64) || !env || !headers) return false;
    const transport = JSON.stringify([type, endpoint]);
    const old = entries.get(key) ?? [];
    old.push({transport, inputs: JSON.stringify([env, headers])});
    entries.set(key, old);
    return true;
  }
  for (const row of packages) {
    if (!record(row) || !text(row.registryType, 64) || !text(row.identifier) || !optionalText(row.version)
      || !record(row.transport)) return;
    const id = row.identifier.startsWith('https://') ? location(row.identifier) : row.identifier;
    const endpoint = row.transport.url === undefined ? null : location(row.transport.url, {allowHttp: true});
    if (!id || endpoint === undefined) return;
    const key = JSON.stringify(['package', row.registryType, id, row.version ?? null]);
    if (!add(key, row.transport.type, endpoint, inputNames(row.environmentVariables), inputNames(row.transport.headers, true))) return;
  }
  for (const row of remotes) {
    if (!record(row)) return;
    const endpoint = location(row.url);
    if (!endpoint) return;
    if (!add(JSON.stringify(['remote', endpoint]), row.type, null, [], inputNames(row.headers, true))) return;
  }
  return {description:server.description, entries};
}

function snapshot(value) {
  if (!record(value)) return;
  if (Object.hasOwn(value, 'server') && Object.hasOwn(value, 'servers')) return;
  if (Object.hasOwn(value, 'server')) return {rows:[value], continued:false};
  if (!Array.isArray(value.servers) || value.servers.length > LIMIT || !record(value.metadata)) return;
  const cursor = value.metadata.nextCursor;
  if (cursor !== undefined && typeof cursor !== 'string') return;
  return {rows:value.servers, continued:Boolean(cursor)};
}

export function compareListing(manifestText, snapshotText) {
  const manifest = decodeJson(manifestText, 'manifest');
  if (manifest.code) return manifest;
  const response = decodeJson(snapshotText, 'snapshot');
  if (response.code) return response;
  const intended = manifest.value;
  if (!identity(intended)) return {code:'INVALID_MANIFEST_IDENTITY'};
  const want = projection(intended);
  if (!want) return {code:'UNSUPPORTED_MANIFEST_PROJECTION'};
  const listing = snapshot(response.value);
  if (!listing) return {code:'INVALID_SNAPSHOT'};
  const matches = listing.rows.filter(row => record(row) && identity(row.server)
    && row.server.name === intended.name && row.server.version === intended.version);
  const unreadable = listing.rows.some(row => !record(row) || !identity(row.server));

  if (matches.length > 1) return {state:'unconfirmed', findings:[{code:'DUPLICATE_EXACT_MATCH'}]};
  if (matches.length === 0) {
    if (unreadable || listing.continued) return {state:'unconfirmed', findings:[{code:'EXACT_MATCH_UNCONFIRMED'}]};
    return {state:'absent', findings:[{code:'EXACT_MATCH_ABSENT_FROM_SNAPSHOT'}]};
  }
  if (unreadable) return {state:'unconfirmed', findings:[{code:'INVALID_SNAPSHOT_RECORD'}]};
  const match = matches[0];
  const actual = projection(match.server);
  if (!actual) return {state:'unconfirmed', findings:[{code:'UNSUPPORTED_SNAPSHOT_PROJECTION'}]};
  const state = match._meta?.[OFFICIAL]?.status;
  const knownStatus = state === 'active' || state === 'deprecated' || state === 'deleted';
  const findings = [];
  if (!knownStatus) findings.push({code:'LISTING_STATUS_UNCONFIRMED'});
  else if (state !== 'active') findings.push({code:'LISTING_NOT_ACTIVE'});
  if (want.description !== actual.description) findings.push({code:'DESCRIPTION_CHANGED'});
  const desiredKeys = [...want.entries.keys()].sort(), actualKeys = [...actual.entries.keys()].sort();
  if (!same(desiredKeys, actualKeys) || desiredKeys.some(k => actual.entries.has(k) && want.entries.get(k).length !== actual.entries.get(k).length)) {
    findings.push({code:'DISTRIBUTION_CHANGED'});
  }
  const commonKeys = desiredKeys.filter(k => actual.entries.has(k));
  const listBy = (rows, field) => rows.map(x => x[field]).sort();
  if (commonKeys.some(k => !same(listBy(want.entries.get(k), 'transport'), listBy(actual.entries.get(k), 'transport')))) {
    findings.push({code:'TRANSPORT_CHANGED'});
  }
  if (commonKeys.some(k => {
    const a = want.entries.get(k), b = actual.entries.get(k);
    if (!same(listBy(a, 'inputs'), listBy(b, 'inputs'))) return true;
    const transports = listBy(a, 'transport');
    return same(transports, listBy(b, 'transport'))
      && !same(a.map(x => JSON.stringify([x.transport, x.inputs])).sort(), b.map(x => JSON.stringify([x.transport, x.inputs])).sort());
  })) findings.push({code:'REQUIRED_INPUTS_CHANGED'});
  return {state: !knownStatus ? 'unconfirmed' : state === 'active' ? 'matched' : 'non-active', findings};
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
