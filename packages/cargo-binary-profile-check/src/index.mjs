const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const bounded = (x,n) => Array.isArray(x) && x.length <= n;
const text = x => typeof x === 'string' && x.length > 0 && x.length <= 128 && x.trim() === x && !/[\p{Cc}]/u.test(x);
const explicit = (x,n) => bounded(x,n) && x.every(text) && new Set(x).size === x.length;
const own = (o,k) => Object.hasOwn(o,k);

function readProfile(p) {
  if (!object(p) || Object.keys(p).some(k => !['package','binary','effectiveFeatures'].includes(k))
    || !object(p.package) || Object.keys(p.package).some(k => !['name','version'].includes(k))
    || !text(p.package.name) || !text(p.package.version) || !text(p.binary)) return;
  if (own(p,'effectiveFeatures') && p.effectiveFeatures !== null && !explicit(p.effectiveFeatures,256)) return;
  return p;
}

function inspectTarget(target,index) {
  if (!object(target) || !text(target.name) || !explicit(target.kind,32) || !target.kind.length) {
    return {code:'INVALID_TARGET',targetIndex:index};
  }
  const requirements = own(target,'required-features') ? target['required-features'] : [];
  if (!explicit(requirements,256)) return {code:'INVALID_REQUIRED_FEATURES',targetIndex:index};
  if (target.kind.includes('bin') && target.kind.length !== 1) return {code:'INVALID_TARGET_KIND',targetIndex:index};
  return {binary:target.kind[0] === 'bin',requirements};
}

export function checkBinaryProfile(metadata,profile) {
  const m = decodeJson(metadata,'cargo-metadata');
  if (m.code) return m;
  const p = decodeJson(profile,'launch-profile');
  if (p.code) return p;
  const launch = readProfile(p.value);
  if (!launch) return {code:'INVALID_LAUNCH_PROFILE'};
  const data = m.value;
  if (!object(data) || data.version !== 1 || !bounded(data.packages,1024)) return {code:'INVALID_METADATA_V1'};
  const matches = [];
  for (const [packageIndex,pkg] of data.packages.entries()) {
    if (!object(pkg) || !text(pkg.name) || !text(pkg.version)) return {code:'INVALID_PACKAGE',packageIndex};
    if (pkg.name === launch.package.name && pkg.version === launch.package.version) matches.push({packageIndex,pkg});
  }
  if (!matches.length) return {state:'package-absent',findings:[{code:'EXPECTED_PACKAGE_NOT_FOUND'}]};
  if (matches.length > 1) return {state:'unconfirmed',findings:[{code:'EXPECTED_PACKAGE_AMBIGUOUS',packageIndexes:matches.map(m => m.packageIndex)}]};
  const {pkg,packageIndex} = matches[0];
  if (!bounded(pkg.targets,512)) return {code:'INVALID_PACKAGE_TARGETS',packageIndex};
  const binaries = [], other = [];
  for (const [targetIndex,target] of pkg.targets.entries()) {
    const info = inspectTarget(target,targetIndex);
    if (info.code) return {...info,packageIndex};
    if (target.name !== launch.binary) continue;
    if (info.binary) binaries.push({targetIndex,requirements:info.requirements});
    else other.push(targetIndex);
  }
  if (!binaries.length) {
    return other.length
      ? {state:'target-not-binary',findings:[{code:'EXPECTED_TARGET_NOT_BINARY',packageIndex,targetIndexes:other}]}
      : {state:'binary-absent',findings:[{code:'EXPECTED_BINARY_NOT_FOUND',packageIndex}]};
  }
  if (binaries.length > 1) return {state:'unconfirmed',findings:[{code:'EXPECTED_BINARY_AMBIGUOUS',packageIndex,targetIndexes:binaries.map(b => b.targetIndex)}]};
  const {requirements,targetIndex} = binaries[0];
  if (!requirements.length) return {state:'matched',findings:[]};
  if (!Array.isArray(launch.effectiveFeatures)) {
    return {state:'unconfirmed',findings:[{code:'EFFECTIVE_FEATURES_UNCONFIRMED',packageIndex,targetIndex,requiredCount:requirements.length}]};
  }
  const enabled = new Set(launch.effectiveFeatures);
  const missingIndexes = requirements.flatMap((name,index) => enabled.has(name) ? [] : [index]);
  if (missingIndexes.length) {
    return {state:'features-missing',findings:[{code:'REQUIRED_FEATURES_MISSING',packageIndex,targetIndex,requirementIndexes:missingIndexes}]};
  }
  return {state:'matched',findings:[]};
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
