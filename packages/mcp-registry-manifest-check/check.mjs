export const MAX_FILE_BYTES = 1024 * 1024;

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const has = (object, name) => Object.hasOwn(object, name);
const length = value => [...value].length;

function nameShape(value) {
  if (!text(value) || value !== value.trim() || value.length > 200 || !/^[A-Za-z0-9.-]+\/[A-Za-z0-9][A-Za-z0-9._-]*[A-Za-z0-9]$/.test(value)) return false;
  const labels = value.split('/')[0].split('.');
  return labels.length >= 2 && labels.every(label => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label));
}

function exactVersion(value) {
  if (!text(value) || length(value) > 255 || value.toLowerCase() === 'latest') return false;
  // The Registry permits non-SemVer identifiers, but not a range or wildcard selection.
  return !/[\s*^~<>=|]/.test(value) && !/^(?:v?\d+\.)*[xX](?:\.(?:\d+|[xX]))*(?:$|-)/.test(value);
}

function endpoint(value, remote) {
  if (typeof value !== 'string' || /\s/.test(value)) return false;
  // The schema permits URL templates. Do not expand variables or try to resolve a host.
  return (remote ? /^https:\/\/[^/?#]+/ : /^https?:\/\/[^/?#]+/).test(value);
}

export function checkManifest(value) {
  const findings = [];
  const add = (code, path) => findings.push({code, path});
  if (!isObject(value)) return [{code: 'MANIFEST_OBJECT', path: ''}];

  if (!nameShape(value.name)) add('SERVER_NAME', '/name');
  if (!text(value.description) || length(value.description) > 100) add('SERVER_DESCRIPTION', '/description');
  if (!exactVersion(value.version)) add('SERVER_VERSION', '/version');

  if (!(Array.isArray(value.packages) && value.packages.length) &&
      !(Array.isArray(value.remotes) && value.remotes.length)) add('DISTRIBUTION_REQUIRED', '');
  if (has(value, 'packages') && !Array.isArray(value.packages)) add('PACKAGES_ARRAY', '/packages');
  if (has(value, 'remotes') && !Array.isArray(value.remotes)) add('REMOTES_ARRAY', '/remotes');

  if (Array.isArray(value.packages)) for (const [index, pkg] of value.packages.entries()) {
    const path = '/packages/' + index;
    if (!isObject(pkg)) { add('PACKAGE_OBJECT', path); continue; }
    if (!text(pkg.registryType)) add('PACKAGE_REGISTRY_TYPE', path + '/registryType');
    if (!text(pkg.identifier)) add('PACKAGE_IDENTIFIER', path + '/identifier');
    if (has(pkg, 'version') && !exactVersion(pkg.version)) add('PACKAGE_VERSION', path + '/version');
    if (!isObject(pkg.transport) || !['stdio', 'streamable-http', 'sse'].includes(pkg.transport.type)) {
      add('PACKAGE_TRANSPORT', path + '/transport');
    } else if (pkg.transport.type !== 'stdio' && !endpoint(pkg.transport.url, false)) {
      add('PACKAGE_TRANSPORT_URL', path + '/transport/url');
    }
  }

  if (Array.isArray(value.remotes)) for (const [index, remote] of value.remotes.entries()) {
    const path = '/remotes/' + index;
    if (!isObject(remote)) { add('REMOTE_OBJECT', path); continue; }
    if (!['streamable-http', 'sse'].includes(remote.type)) add('REMOTE_TRANSPORT', path + '/type');
    if (!endpoint(remote.url, true)) add('REMOTE_URL', path + '/url');
  }
  return findings;
}
