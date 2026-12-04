import {constants, lstatSync, openSync, closeSync, fstatSync, readSync, opendirSync} from 'node:fs';
import {join} from 'node:path';
const MAX = 256 * 1024;
const classifier = [
  ['HOST_VARIABLE', /\$(?:\{(?:CLAUDE_PLUGIN_ROOT|CLAUDE_PROJECT_DIR|CLAUDE_CONFIG_DIR)\}|(?:CLAUDE_PLUGIN_ROOT|CLAUDE_PROJECT_DIR|CLAUDE_CONFIG_DIR)\b)/],
  ['HOST_COMMAND', /(?:^|[\s\x60])\/(?:config|permissions|hooks)(?=$|[\s\x60])/],
  ['HOST_HOOK', /\b(?:PreToolUse|PostToolUse|UserPromptSubmit)\b/],
];
const portable = new Set(['sh','bash','python3','node']);
const read = (path, limit, firstLine = false) => {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  try {
    if (!fstatSync(fd).isFile()) throw Error();
    const buffer = Buffer.alloc(limit + 1);
    let total = 0;
    while (total < buffer.length) {
      const read = readSync(fd, buffer, total, buffer.length - total, null);
      if (!read) break;
      total += read;
      if (firstLine && buffer.subarray(0,total).includes(10)) break;
    }
    const newline = firstLine ? buffer.subarray(0,total).indexOf(10) : -1;
    if ((newline < 0 && total > limit) || newline > limit) throw Error();
    return new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,newline < 0 ? total : newline));
  } finally {closeSync(fd);}
};
function scan(root) {
  if (!root) throw Error();
  // POSIX lstat follows a final link when the argument ends with a slash.
  // Strip directory suffixes without resolving any parent components.
  let suffixEnd = root.length;
  while (suffixEnd > 0) {
    const ch = root[suffixEnd - 1];
    if (ch === '/' || (ch === '.' && suffixEnd > 1 && root[suffixEnd - 2] === '/')) suffixEnd--;
    else break;
  }
  root = root.slice(0, suffixEnd) || '/';
  if (!lstatSync(root).isDirectory()) throw Error();
  const lines = read(join(root,'SKILL.md'), MAX).split(/\r?\n/);
  const end = lines.indexOf('---',1);
  if (lines[0] !== '---' || end < 0) throw Error();
  const findings = [];
  const scanSignals = (text, line) => {
    for (const [code,pattern] of classifier) {
      if (pattern.test(text)) findings.push({code,classification:'host-specific',line});
    }
  };
  let blockIndent = null;
  for (let i=1;i<end;i++) {
    const line = lines[i];
    const indent = /^ */.exec(line)[0].length;
    if (blockIndent !== null) {
      if (!line.trim()) continue;
      if (indent > blockIndent) {
        scanSignals(line, i+1);
        continue;
      }
      blockIndent = null;
    }
    if (/^(?:allowed-tools|'allowed-tools'|"allowed-tools")\s*:/.test(lines[i])) {
      findings.push({code:'HOST_EXTENSION',classification:'host-specific',field:'allowed-tools',line:i+1});
    }
    if (/^\s*#/.test(lines[i])) continue;
    const field = lines[i].match(/^[ \t]*(?:[\w.-]+|'[^']+'|"[^"]+")[ \t]*:[ \t]*(.*)$/);
    if (field && /^[|>](?:[1-9][+-]?|[+-][1-9]?)?(?:[ \t]+#.*)?[ \t]*$/.test(field[1])) {
      blockIndent = indent;
    }
    scanSignals(field ? field[1] : line, i+1);
  }
  for(let i=end+1;i<lines.length;i++) scanSignals(lines[i], i+1);
  let visits = 0;
  const stack = [''];
  while(stack.length) {
    const dir = stack.pop();
    const absolute = join(root,dir);
    if (!lstatSync(absolute).isDirectory()) throw Error();
    const handle = opendirSync(absolute);
    const files = [];
    try {
      for (let entry; (entry = handle.readSync());) {
        if (++visits > 512) throw Error();
        files.push(entry);
      }
    } finally { handle.closeSync(); }
    files.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
    for (const entry of files) {
      const relative = dir ? dir+'/'+entry.name : entry.name;
      if (entry.isDirectory()) { stack.push(relative); continue; }
      if (!entry.isFile() || !relative.startsWith('scripts/')) continue;
      const first = read(join(root,relative), 1024, true);
      if (!first.startsWith('#!')) continue;
      const [program,...args] = first.slice(2).trim().split(/\s+/);
      const executable = program.split('/').at(-1);
      const runtime = executable === 'env' ? (args[0]==='-S' ? args[1] : args[0]) : executable;
      if (!portable.has(runtime)) findings.push({code:'SCRIPT_RUNTIME_UNKNOWN',classification:'unknown',path:relative});
    }
  }
  return findings;
}
try {
  const args = process.argv.slice(2);
  if (args.length !== 1) throw Error();
  const findings = scan(args[0]);
  console.log(JSON.stringify({classification:findings.some(f=>f.classification==='host-specific')?'host-specific':findings.length?'unknown':'portable', findings}));
  process.exitCode = findings.length ? 1 : 0;
} catch {
  console.log(JSON.stringify({code:'INVALID_SKILL_INPUT'}));
  process.exitCode = 2;
}
