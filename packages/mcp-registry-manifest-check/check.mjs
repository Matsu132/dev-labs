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

// Match the range-like forms recognized by the Registry; other version identifiers may be non-SemVer.
const versionRange = [
  /^\s*(?:\^|~|>=|<=|>|<|=)\s*v?\d+(?:\.\d+){0,3}(?:-[0-9A-Za-z.-]+)?\s*$/,
  /^\s*v?\d+(?:\.\d+){0,3}(?:-[0-9A-Za-z.-]+)?\s-\s*v?\d+(?:\.\d+){0,3}(?:-[0-9A-Za-z.-]+)?\s*$/,
  /^\s*(?:v?\d+(?:\.\d+){0,3}(?:-[0-9A-Za-z.-]+)?\s*)(?:\|\|\s*v?\d+(?:\.\d+){0,3}(?:-[0-9A-Za-z.-]+)?\s*)+$/,
];
const dottedVersion = /^\s*(?:v?\d+|x|X|\*)(?:\.(?:\d+|x|X|\*)){1,2}(?:-[0-9A-Za-z.-]+)?\s*$/;

function exactVersion(value) {
  if (!text(value) || length(value) > 255 || value === 'latest') return false;
  return !versionRange.some(pattern => pattern.test(value)) &&
    !(dottedVersion.test(value) && /[xX*]/.test(value));
}

function endpoint(value, remote) {
  if (typeof value !== 'string' || /\s/.test(value)) return false;
  const hasAuthority = (remote ? /^https:\/\/[^/?#]+/ : /^https?:\/\/[^/?#]+/).test(value);
  if (!hasAuthority) return false;
  // Keep supported URL templates unexpanded: the conformance of their substituted values is not checked here.
  if (/\{[^{}]+\}/.test(value)) return true;
  if (/[{}\\]/.test(value) || /%(?![0-9A-Fa-f]{2})/.test(value)) return false;
  // URL.canParse performs a local syntax check, including the port and host, without a request or DNS lookup.
  return URL.canParse(value);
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
