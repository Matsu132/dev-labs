const own = (o,k) => Object.hasOwn(o,k);
const object = o => o!==null && typeof o==='object' && !Array.isArray(o);
const segment = s => s!=='.' && s!=='..' && /^[A-Za-z0-9_~.-]{1,96}$/.test(s);
const slashPath = s => typeof s==='string' && s.length>0 && s.length<=512 && s.split('/').every(segment);
function moduleSegment(s) {
  if (s.startsWith('.') || s.endsWith('.')) return false;
  const prefix=s.split('.',1)[0];
  return !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(prefix) && !/~[0-9]+$/.test(prefix);
}
const modulePath = s => slashPath(s) && /^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+\//.test(s)
  && s.split('/').every(moduleSegment);
const suffixPattern = /^v(0|[1-9][0-9]{0,5})$/;

function readModule(source) {
  const lines = source.split(/\r?\n/);
  if (lines.length>256 || lines.some(x=>x.length>1024)) return {code:'MODULE_EXCERPT_LIMIT'};
  const rows = lines.map(x=>x.trim()).filter(x=>x && !x.startsWith('//'));
  if (rows.length!==1) return {code:'MODULE_DIRECTIVE_REQUIRED'};
  const m = /^module[ \t]+(?:"([^"\\]+)"|([^\s"]+))(?:[ \t]+\/\/.*)?$/.exec(rows[0]);
  if (!m || !modulePath(m[1]??m[2])) return {code:'UNSUPPORTED_MODULE_DIRECTIVE'};
  return {module:m[1]??m[2]};
}

function readTag(tag) {
  if (!slashPath(tag) || tag.startsWith('refs/tags/')) return;
  const parts=tag.split('/');
  // slashPath already restricts punctuation and excludes empty components.
  if (parts.some(part=>part.startsWith('.') || part.endsWith('.lock')
    || part.includes('..') || part.includes('~'))) return;
  const version=parts.pop();
  const m=/^v(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(version);
  if (!m) return;
  const pre=m[4];
  if (pre && pre.split('.').some(x=>/^0\d+$/.test(x))) return;
  // Within the supported SemVer subset, Go recognizes both the no-base
  // form and the terminal 0.timestamp-revision forms as pseudo-versions.
  if (pre && ((m[2]==='0' && m[3]==='0' && /^\d{14}-[A-Za-z0-9]+$/.test(pre))
    || /(?:^|\.)0\.\d{14}-[A-Za-z0-9]+$/.test(pre))) return;
  return {major:Number(m[1]),prefix:parts.join('/')};
}

export function checkGoReleaseTag(source, encodedProfile) {
  const d=readModule(source);
  if (d.code) return d;
  const parsed=decodeJson(encodedProfile,'release-profile');
  if (parsed.code) return parsed;
  const p=parsed.value;
  if (!object(p) || Object.keys(p).some(k=>!['repositoryModulePath','moduleDirectory','tag'].includes(k))
    || !modulePath(p.repositoryModulePath) || !(p.moduleDirectory==='.' || slashPath(p.moduleDirectory))
    || !own(p,'tag') || typeof p.tag!=='string') return {code:'INVALID_RELEASE_PROFILE'};

  if (d.module.startsWith('gopkg.in/') || p.repositoryModulePath.startsWith('gopkg.in/')) {
    return {state:'unsupported',findings:[{code:'UNSUPPORTED_GOPKG_IN_MODULE'}]};
  }
  const tag=readTag(p.tag);
  if (!tag) return {state:'unsupported',findings:[{code:'UNSUPPORTED_VERSION_TAG'}]};

  const pieces=d.module.split('/');
  const terminal=pieces.at(-1);
  const suffix=suffixPattern.exec(terminal);
  if (!suffix && /^v[0-9.]+$/.test(terminal)) return {state:'unsupported',findings:[{code:'UNSUPPORTED_VERSION_SUFFIX'}]};
  const expectedSuffix=tag.major>=2?'v'+tag.major:null;
  const moduleSuffix=suffix ? terminal : null;
  const directories=p.moduleDirectory==='.'?[]:p.moduleDirectory.split('/');
  const logicalPath=suffix ? pieces.slice(0,-1).join('/') : d.module;
  const pathAt=dirs=>[p.repositoryModulePath,...dirs].join('/');
  const hasMajorDirectory=moduleSuffix!==null && directories.at(-1)===moduleSuffix
    && pathAt(directories.slice(0,-1))===logicalPath;
  if (hasMajorDirectory) directories.pop();
  const logicalDir=directories.join('/');
  const expectedLogicalPath=pathAt(directories);

  const findings=[];
  if (logicalPath!==expectedLogicalPath) findings.push({code:'MODULE_DIRECTORY_MISMATCH'});
  if (moduleSuffix!==expectedSuffix) findings.push({code:'MODULE_MAJOR_SUFFIX_MISMATCH'});
  if (tag.prefix!==logicalDir) findings.push({code:'TAG_SUBDIRECTORY_PREFIX_MISMATCH'});
  return {state:findings.length?'findings':'matched',layout:hasMajorDirectory?'major-version-directory':logicalDir?'submodule':'root',findings};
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
