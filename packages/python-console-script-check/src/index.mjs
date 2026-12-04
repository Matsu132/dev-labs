const NAME = /^[\w.-]{1,128}$/u;
const GROUP = /^\w+(?:\.\w+)*$/u;
const IDENT = '[_\\p{XID_Start}][_\\p{XID_Continue}]*';
const QUAL = IDENT + '(?:\\.' + IDENT + ')*';
const REF = new RegExp('^(' + QUAL + ')[ \\t]*:[ \\t]*(' + QUAL + ')$', 'u');
const LIMIT = 2048;

function target(value, wheel) {
  if (value.length > 512) return;
  // Historical wheel extras are not part of object-target parity.
  if (wheel) value = value.replace(/[ \t]*\[[ \t]*[\w.-]+(?:[ \t]*,[ \t]*[\w.-]+)*[ \t]*\]$/, '');
  const match = REF.exec(value);
  if (match) return match[1] + ':' + match[2];
}

function parse(text, project) {
  const rows = text.split(/\r?\n/);
  if (rows.at(-1) === '') rows.pop();
  const entries = new Map();
  const findings = [];
  if (rows.length > LIMIT) return {code: project ? 'PROJECT_LINE_LIMIT' : 'WHEEL_LINE_LIMIT'};
  let active = false;
  let inGroup = false;
  let sawTable = false;
  for (const [index, raw] of rows.entries()) {
    const line = index + 1;
    const s = raw.trim();
    if (!s || s.startsWith('#') || (!project && s.startsWith(';'))) continue;
    const header = /^\[([^\]]+)\](?:[ \t]*#.*)?$/.exec(s);
    if (header) {
      const group = header[1];
      inGroup = true;
      active = group === (project ? 'project.scripts' : 'console_scripts');
      if (!GROUP.test(group) || (project && !active)) return {code: project ? 'INVALID_PROJECT_LINE' : 'INVALID_WHEEL_LINE', line};
      if (active && sawTable) findings.push({code: project ? 'DUPLICATE_PROJECT_TABLE' : 'DUPLICATE_WHEEL_GROUP', line});
      if (active) sawTable = true;
      continue;
    }
    if (s.startsWith('[')) return {code: project ? 'INVALID_PROJECT_LINE' : 'INVALID_WHEEL_LINE', line};
    if (!active) {
      if (project || !inGroup) {
        return {code: project ? 'INVALID_PROJECT_LINE' : 'INVALID_WHEEL_LINE', line};
      }
      continue;
    }
    const eq = s.indexOf('=');
    let name = eq < 0 ? '' : s.slice(0, eq).trim();
    let value = eq < 0 ? '' : s.slice(eq + 1).trim();
    if (project) {
      const keyMatch = /^(["'])([\w.-]+)\1$/.exec(name);
      if (keyMatch) name = keyMatch[2];
      else if (name.includes('.')) name = '';
      // Explicit single-line TOML subset; neither name nor value uses escapes.
      const valMatch = /^(["'])([^"']+)\1(?:[ \t]*#.*)?$/.exec(value);
      value = valMatch?.[2] ?? '';
    }
    const normalized = target(value, !project);
    if (!NAME.test(name) || !normalized) {
      return {code: project ? 'INVALID_PROJECT_LINE' : 'INVALID_WHEEL_LINE', line};
    }
    const prev = entries.get(name);
    if (prev) findings.push({code: project ? 'DUPLICATE_PROJECT_SCRIPT' : 'DUPLICATE_WHEEL_SCRIPT', line, firstLine: prev.line});
    else entries.set(name, {line, target: normalized});
  }
  if (project && !sawTable) return {code: 'PROJECT_TABLE_REQUIRED'};
  return {entries, findings};
}

export function compareConsoleScripts(project, wheel, expected) {
  if (expected !== undefined && !NAME.test(expected)) return {code: 'INVALID_EXPECTED_LAUNCHER'};
  const a = parse(project, true);
  if (a.code) return a;
  const b = parse(wheel, false);
  if (b.code) return b;
  const findings = [...a.findings, ...b.findings];
  for (const [name, source] of a.entries) {
    const packaged = b.entries.get(name);
    if (!packaged) findings.push({code: 'MISSING_PACKAGED_SCRIPT', projectLine: source.line});
    else if (source.target !== packaged.target) findings.push({code: 'SCRIPT_TARGET_CHANGED', projectLine: source.line, wheelLine: packaged.line});
  }
  for (const [name, row] of b.entries) {
    if (!a.entries.has(name)) findings.push({code: 'UNDECLARED_PACKAGED_SCRIPT', wheelLine: row.line});
  }
  if (expected !== undefined && !b.entries.has(expected)) findings.push({code: 'EXPECTED_LAUNCHER_MISSING'});
  return {findings};
}
