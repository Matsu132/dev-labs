import {closeSync, constants, fstatSync, openSync, readSync} from 'node:fs';

const limit = 64 * 1024;
const packagePath = value => typeof value === 'string' && /^packages\/[a-z0-9][a-z0-9-]{0,63}(?![\s\S])/.test(value);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function readJSON(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > limit) throw new Error();
    const buffer = Buffer.alloc(limit + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const count = readSync(fd, buffer, offset, buffer.length - offset, null);
      if (!count) break;
      offset += count;
    }
    if (offset > limit) throw new Error();
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(buffer.subarray(0, offset)));
  } finally { closeSync(fd); }
}

function compare(manifest, steps) {
  if (!object(manifest) || !Array.isArray(manifest.workspaces) ||
      manifest.workspaces.length > 256 || !manifest.workspaces.every(packagePath) ||
      new Set(manifest.workspaces).size !== manifest.workspaces.length ||
      !Array.isArray(steps) || steps.length > 256) throw new Error();
  const workspaces = new Set(manifest.workspaces);
  return steps.flatMap((step, stepIndex) => {
    if (!object(step) || !packagePath(step.packagePath) ||
        !['workspace','standalone'].includes(step.mode) ||
        (step.cwd !== '.' && !packagePath(step.cwd))) throw new Error();
    const workspace = workspaces.has(step.packagePath);
    const expectedMode = workspace ? 'workspace' : 'standalone';
    const expectedCwd = workspace ? '.' : step.packagePath;
    const codes = [];
    if (step.mode !== expectedMode) codes.push('MODE_MISMATCH');
    if (step.cwd !== expectedCwd) codes.push('START_DIRECTORY_MISMATCH');
    return codes.map(code => ({stepIndex, code}));
  });
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args.some(arg => !arg || arg.startsWith('-'))) throw new Error();
  const findings = compare(readJSON(args[0]), readJSON(args[1]));
  console.log(JSON.stringify({findings}));
  process.exitCode = findings.length ? 1 : 0;
} catch {
  console.log(JSON.stringify({code: 'INVALID_INPUT'}));
  process.exitCode = 2;
}
