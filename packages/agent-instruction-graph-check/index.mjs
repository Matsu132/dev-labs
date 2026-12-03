import {constants, openSync, fstatSync, readSync, closeSync} from 'node:fs';
import {posix} from 'node:path';

const FILE_BUDGET = 8192;
const INPUT_BUDGET = 512 * 1024;
const MAX_DEPTH = 5;
const MAX_FILES = 64;
const safe = /^[A-Za-z0-9._/-]+$/;
const filename = s => typeof s === 'string' && s.length <= 200 && safe.test(s) && !/[^A-Za-z0-9._/-]/.test(s) &&
  !s.startsWith('/') && s.split('/').every(part => part && part !== '..' && part !== '.');
function load(path) {
  const fd = openSync(path, constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try {
    if (!fstatSync(fd).isFile()) throw Error();
    const buf = Buffer.alloc(INPUT_BUDGET + 1);
    let length = 0;
    while (length < buf.length) {
      const n = readSync(fd, buf, length, buf.length - length, null);
      if (!n) break;
      length += n;
    }
    if (length > INPUT_BUDGET) throw Error();
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,length)));
  } finally {closeSync(fd);}
}
function validate(input) {
  if (!Array.isArray(input?.files) || input.files.length < 1 || input.files.length > MAX_FILES) throw Error();
  const files = new Map();
  for (const f of input.files) {
    if (!filename(f?.path) || typeof f.content !== 'string' || files.has(f.path)) throw Error();
    files.set(f.path, f.content);
  }
  const findings = [];
  const paths = [...files.keys()].sort();
  const add = (code,path,details={}) => findings.push({code,path,...details});
  const eligible = new Set();
  for (const path of paths) {
    if (Buffer.byteLength(files.get(path)) > FILE_BUDGET) add('FILE_SIZE_BUDGET',path);
    else eligible.add(path);
    if (posix.basename(path)!=='AGENTS.md' || path==='AGENTS.md') continue;
    let dir = posix.dirname(posix.dirname(path));
    for (;;) {
      const parent = posix.join(dir,'AGENTS.md');
      if (files.has(parent)) {add('NESTED_AGENTS_SCOPE',path,{relatedPath:parent});break;}
      if (dir === '.') break;
      dir = posix.dirname(dir);
    }
  }
  const edges = new Map();
  function imports(path) {
    if (edges.has(path)) return edges.get(path);
    const result = [];
    edges.set(path,result);
    if (!eligible.has(path)) return result;
    let fence = null;
    const lines = files.get(path).split(/\r?\n/);
    for (let i=0;i<lines.length;i++) {
      const line = lines[i];
      const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
      if (fence) {
        if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence=null;
        continue;
      }
      if (marker) {fence=marker[1];continue;}
      const match = line.match(/^ {0,3}@([^\s]+)[ \t]*$/);
      if (!match) continue;
      const target = match[1];
      const lineNumber = i+1;
      if (!safe.test(target) || target.startsWith('/') || /^[~]/.test(target)) {
        add('IMPORT_UNVERIFIABLE',path,{line:lineNumber});
        continue;
      }
      const resolved = posix.normalize(posix.join(posix.dirname(path),target));
      if (!filename(resolved)) add('IMPORT_UNVERIFIABLE',path,{line:lineNumber});
      else if (!files.has(resolved)) add('IMPORT_MISSING',path,{line:lineNumber});
      else result.push({target:resolved,line:lineNumber});
    }
    return result;
  }
  const active = new Set(), depth = new Map();
  function walk(path) {
    if (depth.has(path)) return depth.get(path);
    active.add(path);
    let longest = 0;
    for (const edge of imports(path)) {
      if (active.has(edge.target)) {add('IMPORT_CYCLE',path,{line:edge.line,relatedPath:edge.target});continue;}
      const n = 1 + walk(edge.target);
      if (n > MAX_DEPTH && longest <= MAX_DEPTH) add('IMPORT_DEPTH_LIMIT',path,{line:edge.line,relatedPath:edge.target});
      longest = Math.max(longest,n);
    }
    active.delete(path);
    depth.set(path,longest);
    return longest;
  }
  for (const path of paths) if (posix.basename(path)==='CLAUDE.md') walk(path);
  return findings;
}
try {
  const args=process.argv.slice(2);
  if (args.length!==1) throw Error();
  const findings=validate(load(args[0]));
  console.log(JSON.stringify({findings}));
  process.exitCode=findings.some(f=>!['IMPORT_UNVERIFIABLE','NESTED_AGENTS_SCOPE'].includes(f.code))?1:0;
} catch {
  console.log(JSON.stringify({code:'INVALID_INPUT'}));
  process.exitCode=2;
}
