import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';

const maxBytes = 64 * 1024;
const maxSystems = 32;
const maxNames = 128;
const maxRows = 128;
const groups = ['apps', 'packages', 'legacyPackages'];
const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const namePattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/u;
const name = (v) => typeof v === 'string' && namePattern.test(v) && !/[\r\n]/u.test(v);
function requireThat(ok) {
  if (!ok) throw new Error('INVALID_INPUT');
}

function readFixture(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  try {
    requireThat(fstatSync(fd).isFile());
    const data = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < data.length) {
      const count = readSync(fd, data, offset, data.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    requireThat(offset <= maxBytes);
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, offset)));
  } finally {
    closeSync(fd);
  }
}

function inventory(value) {
  requireThat(record(value) && Object.keys(value).every((key) => groups.includes(key)) && Object.hasOwn(value, 'apps'));
  return new Map(groups.map((group) => {
    const systems = Object.hasOwn(value, group) ? value[group] : {};
    requireThat(record(systems));
    const entries = Object.entries(systems);
    requireThat(entries.length <= maxSystems);
    return [group, new Map(entries.map(([system, names]) => {
      requireThat(name(system) && Array.isArray(names) && names.length <= maxNames && names.every(name));
      const set = new Set(names);
      requireThat(set.size === names.length);
      return [system, set];
    }))];
  }));
}

function report(fixture) {
  requireThat(record(fixture) && Object.keys(fixture).length === 2 &&
    Object.hasOwn(fixture, 'outputs') && Object.hasOwn(fixture, 'launchTable') &&
    Array.isArray(fixture.launchTable) && fixture.launchTable.length > 0 && fixture.launchTable.length <= maxRows);
  const saved = inventory(fixture.outputs);
  const apps = saved.get('apps');
  const packages = saved.get('packages');
  const legacy = saved.get('legacyPackages');
  const wanted = new Set();
  const results = fixture.launchTable.map((row, index) => {
    requireThat(record(row) && Object.hasOwn(row, 'system') && Object.hasOwn(row, 'route') && name(row.system));
    const isDefault = row.route === 'default';
    requireThat(isDefault ? Object.keys(row).length === 2 :
      row.route === 'named' && Object.keys(row).length === 3 && Object.hasOwn(row, 'name') && name(row.name));
    const appName = isDefault ? 'default' : row.name;
    const key = [row.system, row.route, appName].join(':');
    requireThat(!wanted.has(key));
    wanted.add(key);
    let code;
    if (apps.get(row.system)?.has(appName)) {
      code = isDefault ? 'DEFAULT_APP_MATCH' : 'NAMED_APP_MATCH';
    } else if (packages.get(row.system)?.has(appName) || (!isDefault && legacy.get(row.system)?.has(appName))) {
      code = 'UNSUPPORTED_PACKAGE_FALLBACK';
    } else if ([...apps].some(([system, names]) => system !== row.system && names.has(appName))) {
      code = 'APP_ON_OTHER_SYSTEM_ONLY';
    } else {
      code = 'APP_MISSING';
    }
    return { index, code };
  });
  return { results };
}

try {
  requireThat(process.argv.length === 3);
  const output = report(readFixture(process.argv[2]));
  console.log(JSON.stringify(output));
  process.exitCode = output.results.every(({ code }) => code === 'DEFAULT_APP_MATCH' || code === 'NAMED_APP_MATCH') ? 0 : 1;
} catch {
  console.log(JSON.stringify({ code: 'INVALID_INPUT' }));
  process.exitCode = 2;
}
