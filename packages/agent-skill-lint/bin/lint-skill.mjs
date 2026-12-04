import { closeSync, constants, fstatSync, openSync, readSync, opendirSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { lintSkill } from '../dist/index.js';

const maxSkillBytes = 256 * 1024;
const maxEntries = 512;

function readSkillMarkdown(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const file = fstatSync(fd);
    if (!file.isFile() || file.size > maxSkillBytes) throw new Error();
    const bytes = Buffer.alloc(maxSkillBytes + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    if (offset > maxSkillBytes) throw new Error();
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset));
  } finally {
    closeSync(fd);
  }
}

function listFiles(root) {
  const files = [];
  let visited = 0;
  const walk = dir => {
    const directory = opendirSync(dir);
    try {
      for (let entry = directory.readSync(); entry !== null; entry = directory.readSync()) {
        if (++visited > maxEntries) throw new Error();
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile()) files.push(relative(root, full).split(sep).join('/'));
      }
    } finally {
      directory.closeSync();
    }
  };
  walk(root);
  return files;
}

try {
  const args = process.argv.slice(2);
  const checkCompatibility = args[0] === '--check-compatibility';
  const [input] = checkCompatibility ? args.slice(1) : args;
  if (args.length !== (checkCompatibility ? 2 : 1) || !input) throw new Error();
  const dir = resolve(input);
  const files = listFiles(dir);
  if (!files.includes('SKILL.md')) {
    console.log(JSON.stringify({ findings: [{ code: 'SKILL_MD_MISSING' }] }));
    process.exitCode = 1;
  } else {
    const skillMarkdown = readSkillMarkdown(join(dir, 'SKILL.md'));
    const directoryName = basename(dir);
    const findings = lintSkill({ directoryName, skillMarkdown, files }, { checkCompatibility });
    console.log(JSON.stringify({ findings }));
    process.exitCode = findings.length ? 1 : 0;
  }
} catch {
  console.log(JSON.stringify({ code: 'INVALID_INPUT' }));
  process.exitCode = 2;
}
