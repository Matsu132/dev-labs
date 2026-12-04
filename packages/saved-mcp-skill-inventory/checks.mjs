const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const ident = value => typeof value === 'string' && /^[A-Za-z0-9_.-]{1,128}$/.test(value);
const skillName = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 64;
const invalid = () => ({status: 2, code: 'INVALID_INPUT'});

function catalog(x) {
  return object(x) && Object.keys(x).every(k => ['condition', 'tools'].includes(k))
    && (!Object.hasOwn(x, 'condition') || ident(x.condition))
    && Array.isArray(x.tools) && x.tools.length <= 500 && x.tools.every(ident)
    && new Set(x.tools).size === x.tools.length;
}

function compareCatalogs(x) {
  if (!object(x) || Object.keys(x).some(k => k !== 'before' && k !== 'after')
    || !catalog(x.before) || !catalog(x.after)) return invalid();
  if (x.before.condition === undefined || x.after.condition === undefined) {
    return {status: 1, code: 'CONDITION_UNRECORDED'};
  }
  if (x.before.condition !== x.after.condition) return {status: 1, code: 'CONDITION_DIFFERENT'};
  const a = new Set(x.before.tools);
  const b = new Set(x.after.tools);
  const added = [...b].filter(n => !a.has(n)).sort();
  const removed = [...a].filter(n => !b.has(n)).sort();
  return {status: added.length || removed.length ? 1 : 0, code: 'COMPARED', added, removed};
}

function classifyMetadata(x) {
  if (!object(x) || Object.keys(x).some(k => k !== 'kind' && k !== 'metadata')
    || !['source', 'installed'].includes(x.kind) || !object(x.metadata)
    || Object.keys(x.metadata).length > 100
    || Object.values(x.metadata).some(v => typeof v !== 'string')) return invalid();
  const count = Object.keys(x.metadata).filter(k => k.startsWith('github-')).length;
  if (count === 0) return {status: 0, code: 'NO_INSTALL_METADATA', count};
  return x.kind === 'source' ? {status: 1, code: 'REVIEW_INSTALL_METADATA', count}
    : {status: 0, code: 'KEEP_INSTALL_METADATA', count};
}

function inventoryPath(value) {
  if (typeof value !== 'string' || value.length < 1 || value.length > 512) return null;
  const path = value.startsWith('./') ? value.slice(2) : value;
  return path.split('/').every(s => s !== '.' && s !== '..' && /^[A-Za-z0-9_.-]+$/.test(s)) ? path : null;
}

function checkContributions(x) {
  if (!object(x) || !object(x.contributes) || !Array.isArray(x.contributes.chatSkills)
    || x.contributes.chatSkills.length > 200 || !Array.isArray(x.files) || x.files.length > 500) return invalid();
  const files = new Map();
  for (const row of x.files) {
    const path = object(row) && inventoryPath(row.path);
    if (!path || files.has(path) || (Object.hasOwn(row,'name') && typeof row.name !== 'string')) return invalid();
    files.set(path, row);
  }
  const findings = [];
  const seen = new Set();
  x.contributes.chatSkills.forEach((row, index) => {
    const path = object(row) && inventoryPath(row.path);
    if (!path || !path.endsWith('/SKILL.md')) {
      findings.push({index, code: 'INVALID_SKILL_PATH'});
      return;
    }
    if (seen.has(path)) {
      findings.push({index, code: 'DUPLICATE_CONTRIBUTION'});
      return;
    }
    seen.add(path);
    if (!files.has(path)) {
      findings.push({index, code: 'MISSING_SKILL_FILE'});
      return;
    }
    const parent = path.split('/').at(-2);
    const name = files.get(path).name;
    if (!skillName(name) || name !== parent) findings.push({index, code: 'SKILL_NAME_MISMATCH'});
  });
  return {status: findings.length ? 1 : 0, code: 'CHECKED', findings};
}

export function inspect(kind, value) {
  switch (kind) {
    case 'mcp-tools': return compareCatalogs(value);
    case 'skill-metadata': return classifyMetadata(value);
    case 'vscode-contributions': return checkContributions(value);
    default: return invalid();
  }
}
