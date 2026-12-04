const groups = ['required', 'optional', 'forbidden'];
const maxEntries = 4096;
const has = (o, k) => Object.hasOwn(o, k);
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const rows = o => Array.isArray(o) && o.length <= maxEntries;

function pathOk(p) {
  return typeof p === 'string' && p.length > 0 && p.length <= 512
    && !/[\\:\p{Cc}]/u.test(p)
    && p.split('/').every(s => s.length > 0 && s !== '.' && s !== '..');
}

export function checkPackList(report, contract) {
  if (!Array.isArray(report) || report.length !== 1 || !object(report[0])
    || !has(report[0], 'files') || !rows(report[0].files)
    || !object(contract) || !has(contract, 'required')
    || Object.keys(contract).some(k => !groups.includes(k))) {
    return {code: 'INVALID_SHAPE'};
  }
  const expected = new Map();
  for (const group of groups) {
    const list = has(contract, group) ? contract[group] : [];
    if (!rows(list)) return {code: 'INVALID_CONTRACT_LIST', group};
    for (const [index, path] of list.entries()) {
      if (!pathOk(path)) return {code: 'INVALID_CONTRACT_PATH', group, index};
      if (expected.has(path)) return {code: 'DUPLICATE_CONTRACT_PATH', group, index};
      expected.set(path, {group, index});
    }
  }
  const files = report[0].files;
  for (const [index, row] of files.entries()) {
    if (!object(row) || !has(row, 'path') || !pathOk(row.path)) return {code: 'INVALID_PACK_PATH', index};
  }
  const seen = new Map();
  const findings = [];
  for (const [index, {path}] of files.entries()) {
    if (seen.has(path)) {
      findings.push({code: 'DUPLICATE_PACK_PATH', index, firstIndex: seen.get(path)});
      continue;
    }
    seen.set(path, index);
    const entry = expected.get(path);
    if (!entry) findings.push({code: 'UNEXPECTED_PACK_PATH', index});
    else if (entry.group === 'forbidden') findings.push({code: 'FORBIDDEN_PACK_PATH', index, contractIndex: entry.index});
  }
  for (const [path, entry] of expected) {
    if (entry.group === 'required' && !seen.has(path)) findings.push({code: 'MISSING_REQUIRED_PATH', contractIndex: entry.index});
  }
  return {findings};
}
