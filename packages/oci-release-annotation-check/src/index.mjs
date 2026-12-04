const INDEX = 'application/vnd.oci.image.index.v1+json';
const MANIFEST = 'application/vnd.oci.image.manifest.v1+json';
const fields = ['version','source','revision'];
const prefix = 'org.opencontainers.image.';
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const own = (o,k) => Object.hasOwn(o,k);
const token = x => typeof x === 'string' && /^[a-z0-9][a-z0-9._-]{0,63}$/.test(x) && x !== 'unknown';
const bounded = (x,n) => Array.isArray(x) && x.length <= n;

function tuple(x) {
  if (!object(x) || !token(x.os) || !token(x.architecture) || (own(x,'variant') && !token(x.variant))) return;
  return [x.os,x.architecture,x.variant ?? ''].join('/');
}

function readAnnotations(x) {
  const out = new Map();
  if (x === undefined) return out;
  if (!object(x)) return;
  // Ignore extension annotations and their values.
  for (const name of fields) {
    const key = prefix + name;
    if (!own(x,key)) continue;
    if (typeof x[key] !== 'string' || x[key].length > 2048) return;
    out.set(name,x[key]);
  }
  return out;
}

function readArtifact(x) {
  if (!object(x) || x.schemaVersion !== 2) return;
  const shapeIndex = own(x,'manifests'), shapeManifest = own(x,'config') || own(x,'layers');
  if (shapeIndex === shapeManifest) return;
  const type = shapeIndex ? 'index' : 'manifest';
  if (x.mediaType !== undefined && x.mediaType !== (shapeIndex ? INDEX : MANIFEST)) return;
  const annotations = readAnnotations(x.annotations);
  if (!annotations) return;
  if (shapeManifest) {
    if (!object(x.config) || !bounded(x.layers,512)) return;
    return {type,annotations,descriptorAnnotations:[],platformRows:[]};
  }
  if (!bounded(x.manifests,512)) return;
  const platformRows = [], descriptorAnnotations = [];
  for (const [descriptorIndex,row] of x.manifests.entries()) {
    if (!object(row) || typeof row.mediaType !== 'string' || row.mediaType.length > 256) return;
    // Ignore anything other than immediate, known OCI image descriptors;
    // never resolve a nested index, attestation or another blob.
    if (row.mediaType !== MANIFEST || own(row,'artifactType')
      || (object(row.annotations) && row.annotations['vnd.docker.reference.type'] === 'attestation-manifest')) continue;
    const a = readAnnotations(row.annotations);
    if (!a) return;
    descriptorAnnotations.push(a);
    const key = tuple(row.platform);
    if (key) platformRows.push({descriptorIndex,key,annotations:a});
  }
  return {type,annotations,descriptorAnnotations,platformRows};
}

function readExpectation(x) {
  if (!object(x) || !['index','manifest','platform-descriptors'].includes(x.scope) || !object(x.expected)
    || Object.keys(x).some(k => !['scope','expected','platforms'].includes(k))
    || Object.keys(x.expected).length !== fields.length
    || fields.some(k => !own(x.expected,k) || typeof x.expected[k] !== 'string' || x.expected[k].length === 0
      || x.expected[k].length > 2048 || /[\p{Cc}]/u.test(x.expected[k]))) return;
  const platformKeys = [];
  if (x.scope === 'platform-descriptors') {
    if (!bounded(x.platforms,128) || !x.platforms.length) return;
    for (const row of x.platforms) {
      const key = tuple(row);
      if (!key || platformKeys.includes(key) || Object.keys(row).some(k => !['os','architecture','variant'].includes(k))) return;
      platformKeys.push(key);
    }
  } else if (own(x,'platforms')) return;
  return {scope:x.scope,expected:x.expected,platformKeys};
}

export function checkReleaseAnnotations(artifact, expectation) {
  const a = decodeJson(artifact,'artifact'), e = decodeJson(expectation,'expectations');
  if (a.code) return a;
  if (e.code) return e;
  const data = readArtifact(a.value), plan = readExpectation(e.value);
  if (!data) return {code:'INVALID_OCI_ARTIFACT'};
  if (!plan) return {code:'INVALID_EXPECTATIONS'};
  const {scope,expected,platformKeys} = plan;
  const findings = [];
  if (data.type !== (scope === 'manifest' ? 'manifest' : 'index')) return {findings:[{code:'WRONG_ARTIFACT_SCOPE'}]};
  if (scope !== 'platform-descriptors') {
    for (const field of fields) {
      if (!data.annotations.has(field)) {
        const elsewhere = data.descriptorAnnotations.some(x => x.get(field) === expected[field]);
        findings.push({code:elsewhere ? 'ANNOTATION_AT_OTHER_SCOPE' : 'ANNOTATION_MISSING',field});
      } else if (data.annotations.get(field) !== expected[field]) {
        findings.push({code:'ANNOTATION_VALUE_MISMATCH',field});
      }
    }
    return {findings};
  }

  const selected = [];
  for (const [platformIndex,key] of platformKeys.entries()) {
    const matches = data.platformRows.filter(r => r.key === key);
    if (!matches.length) { findings.push({code:'PLATFORM_DESCRIPTOR_NOT_FOUND',platformIndex}); continue; }
    if (matches.length > 1) { findings.push({code:'PLATFORM_DESCRIPTOR_AMBIGUOUS',platformIndex}); continue; }
    const match = matches[0];
    selected.push({...match,platformIndex});
    for (const field of fields) {
      const value = match.annotations.get(field);
      if (value === undefined) {
        findings.push({code:data.annotations.get(field) === expected[field] ? 'ANNOTATION_AT_OTHER_SCOPE' : 'ANNOTATION_MISSING',field,platformIndex,descriptorIndex:match.descriptorIndex});
      } else if (value !== expected[field]) {
        findings.push({code:'PLATFORM_ANNOTATION_MISMATCH',field,platformIndex,descriptorIndex:match.descriptorIndex});
      }
    }
  }
  for (const field of fields) {
    const present = selected.filter(row => row.annotations.has(field));
    if (new Set(present.map(row => row.annotations.get(field))).size > 1) {
      findings.push({code:'PLATFORM_ANNOTATIONS_DIVERGE',field,platformIndexes:present.map(row => row.platformIndex)});
    }
  }
  return {findings};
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
