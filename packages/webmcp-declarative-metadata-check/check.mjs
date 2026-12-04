import { constants, openSync, fstatSync, readSync, closeSync } from 'node:fs';

const LIMIT = 128 * 1024;
function readMetadata(path) {
  if (!path || path === '-' || path.startsWith('--')) throw new Error();
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > LIMIT) throw new Error();
    const buffer = Buffer.alloc(LIMIT + 1);
    let total = 0;
    while (total < buffer.length) {
      const size = readSync(fd, buffer, total, buffer.length - total, null);
      if (!size) break;
      total += size;
    }
    if (total > LIMIT) throw new Error();
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, total)));
  } finally {
    closeSync(fd);
  }
}
function record(input, required, optional = []) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || required.some((key) => !Object.hasOwn(input, key))
    || Object.keys(input).some((key) => !required.includes(key) && !optional.includes(key))) throw new Error();
}
function list(input, max) {
  if (!Array.isArray(input) || input.length > max) throw new Error();
}
function fields(obj, textFields) {
  for (const key of textFields) {
    if (Object.hasOwn(obj, key) && (typeof obj[key] !== 'string' || obj[key].length > 512)) throw new Error();
  }
}
const visible = (text) => typeof text === 'string' && text.trim().length > 0;

function check(input) {
  record(input, ['schemaVersion', 'forms']);
  if (input.schemaVersion !== 1) throw new Error();
  list(input.forms, 32);
  const findings = [];
  const sources = { explicit: 0, label: 0, aria: 0, missing: 0 };
  let controlCount = 0;
  let groupCount = 0;
  input.forms.forEach((form, formIndex) => {
    record(form, ['controls', 'groups'], ['toolname', 'tooldescription']);
    fields(form, ['toolname', 'tooldescription']);
    list(form.controls, 96);
    list(form.groups, 32);
    for (const [key, code] of [['toolname', 'missing-tool-name'], ['tooldescription', 'missing-tool-description']]) {
      if (!visible(form[key])) findings.push({ code, formIndex });
    }
    const names = new Set();
    form.controls.forEach((control, controlIndex) => {
      const keys = ['name', 'toolparamdescription', 'label', 'aria-description'];
      record(control, [], keys);
      fields(control, keys);
      controlCount++;
      if (!visible(control.name)) findings.push({ code: 'missing-control-name', formIndex, controlIndex });
      else names.add(control.name);
      const source = visible(control.toolparamdescription) ? 'explicit'
        : visible(control.label) ? 'label'
          : visible(control['aria-description']) ? 'aria' : 'missing';
      sources[source]++;
      if (source === 'missing') findings.push({ code: 'missing-control-description', formIndex, controlIndex });
    });
    const declaredGroups = new Set();
    form.groups.forEach((group, groupIndex) => {
      record(group, [], ['name', 'label']);
      fields(group, ['name', 'label']);
      groupCount++;
      if (!visible(group.name)) findings.push({ code: 'missing-group-name', formIndex, groupIndex });
      else {
        if (declaredGroups.has(group.name)) findings.push({ code: 'duplicate-group-name', formIndex, groupIndex });
        declaredGroups.add(group.name);
        if (!names.has(group.name)) findings.push({ code: 'group-without-matching-control', formIndex, groupIndex });
      }
      if (!visible(group.label)) findings.push({ code: 'missing-group-label', formIndex, groupIndex });
    });
  });
  return { schemaVersion: 1, formCount: input.forms.length, controlCount, groupCount, sources, findings };
}

try {
  if (process.argv.length !== 3) throw new Error();
  const result = check(readMetadata(process.argv[2]));
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.findings.length > 0) process.exitCode = 1;
} catch {
  process.stderr.write('invalid-metadata-input\n');
  process.exitCode = 2;
}
