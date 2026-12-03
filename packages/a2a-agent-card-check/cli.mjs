#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_ITEMS = 256;
const MIME = /^[a-z0-9!#$%&'+.^_~-]+\/[a-z0-9!#$%&'+.^_~-]+(?:[ \t]*;[ \t]*[a-z0-9!#$%&'+.^_~-]+=(?:[a-z0-9!#$%&'+.^_~-]+|"[^"\r\n]*"))*$/i;
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const LEGACY = /^0\.3(?:\.0)?$/;
const INTERFACE_VERSION = /^(?:1\.0|0\.3)(?:\.0)?$/;
const SKILL = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const usage = 'Usage: node cli.mjs [--profile 0.3|1.0] [--allow-local-http] <agent-card.json>';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value) => typeof value === 'string' && value.trim() !== '';

async function read(path) {
  const file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error();
    const bytes = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await file.read(bytes, length, bytes.length - length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) throw new Error();
    const result = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
    if (!object(result)) throw new Error();
    return result;
  } finally {
    await file.close();
  }
}

function inspect(card, profile, allowLocalHttp) {
  const findings = [];
  const add = (code, path) => findings.push({ code, path });
  const modern = profile === '1.0' || (profile === undefined &&
    (Object.hasOwn(card, 'supportedInterfaces') || (!Object.hasOwn(card, 'url') &&
     !Object.hasOwn(card, 'protocolVersion') && !Object.hasOwn(card, 'preferredTransport'))));
  const requireText = (obj, key, base = '') => {
    if (!Object.hasOwn(obj, key)) add('MISSING_REQUIRED_FIELD', base + '/' + key);
    else if (!text(obj[key])) add('INVALID_FIELD_SHAPE', base + '/' + key);
  };
  function array(obj, key, base = '', required = false) {
    const path = base + '/' + key;
    if (!Object.hasOwn(obj, key)) {
      if (required) add('MISSING_REQUIRED_FIELD', path);
      return null;
    }
    if (!Array.isArray(obj[key])) {
      add('INVALID_FIELD_SHAPE', path);
      return null;
    }
    if (obj[key].length > MAX_ITEMS) {
      add('COLLECTION_LIMIT_EXCEEDED', path);
      return null;
    }
    return obj[key];
  }
  function endpoint(obj, base = '') {
    requireText(obj, 'url', base);
    if (!text(obj.url)) return;
    const path = base + '/url';
    try {
      if (obj.url !== obj.url.trim() || /[\x00-\x20\x7f\\]/u.test(obj.url)) throw new Error();
      if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(obj.url)) throw new Error();
      const url = new URL(obj.url);
      if (!url.hostname || url.username || url.password) throw new Error();
      if (url.protocol !== 'https:' &&
          !(url.protocol === 'http:' && allowLocalHttp && LOCAL.has(url.hostname))) {
        add('ENDPOINT_REQUIRES_HTTPS', path);
      }
      if (decodeURIComponent(url.pathname).replace(/\/+$/, '').endsWith('/.well-known/agent-card.json')) {
        add('ENDPOINT_IS_CARD_URL', path);
      }
    } catch {
      add('INVALID_ENDPOINT_URL', path);
    }
  }
  function version(obj, key, base, regex) {
    requireText(obj, key, base);
    if (text(obj[key]) && !regex.test(obj[key])) add('UNSUPPORTED_PROTOCOL_VERSION', base + '/' + key);
  }
  const schemeKey = 'securitySchemes';
  if (Object.hasOwn(card, schemeKey) && !object(card[schemeKey])) add('INVALID_FIELD_SHAPE', '/' + schemeKey);
  const definitions = object(card[schemeKey]) ? card[schemeKey] : {};
  const requirementsKey = modern ? 'securityRequirements' : 'security';
  function security(obj, base = '') {
    const requirements = array(obj, requirementsKey, base);
    requirements?.forEach((entry, index) => {
      const path = base + '/' + requirementsKey + '/' + index;
      const map = modern ? entry?.schemes : entry;
      const mapPath = modern ? path + '/schemes' : path;
      if (!object(map)) {
        add('INVALID_FIELD_SHAPE', mapPath);
        return;
      }
      if (Object.keys(map).some((key) => !Object.hasOwn(definitions, key))) add('UNKNOWN_SECURITY_SCHEME', mapPath);
    });
  }
  for (const key of ['name', 'description', 'version']) requireText(card, key);
  if (modern) {
    const interfaces = array(card, 'supportedInterfaces', '', true);
    if (interfaces?.length === 0) add('EMPTY_SUPPORTED_INTERFACES', '/supportedInterfaces');
    interfaces?.forEach((entry, index) => {
      const path = '/supportedInterfaces/' + index;
      if (!object(entry)) {
        add('INVALID_FIELD_SHAPE', path);
        return;
      }
      endpoint(entry, path);
      requireText(entry, 'protocolBinding', path);
      version(entry, 'protocolVersion', path, INTERFACE_VERSION);
    });
  } else {
    endpoint(card);
    requireText(card, 'preferredTransport');
    version(card, 'protocolVersion', '', LEGACY);
    array(card, 'additionalInterfaces')?.forEach((entry, index) => {
      const path = '/additionalInterfaces/' + index;
      if (!object(entry)) {
        add('INVALID_FIELD_SHAPE', path);
        return;
      }
      endpoint(entry, path);
    });
  }

  if (!Object.hasOwn(card, 'capabilities')) add('MISSING_REQUIRED_FIELD', '/capabilities');
  else if (!object(card.capabilities)) add('INVALID_FIELD_SHAPE', '/capabilities');
  else {
    const keys = modern ? ['streaming', 'pushNotifications', 'extendedAgentCard'] :
      ['streaming', 'pushNotifications', 'stateTransitionHistory'];
    for (const key of keys) {
      if (Object.hasOwn(card.capabilities, key) && typeof card.capabilities[key] !== 'boolean') {
        add('NON_BOOLEAN_CAPABILITY', '/capabilities/' + key);
      }
    }
  }
  if (!modern && Object.hasOwn(card, 'supportsAuthenticatedExtendedCard') &&
      typeof card.supportsAuthenticatedExtendedCard !== 'boolean') {
    add('NON_BOOLEAN_CAPABILITY', '/supportsAuthenticatedExtendedCard');
  }
  for (const key of ['defaultInputModes', 'defaultOutputModes']) {
    array(card, key, '', true)?.forEach((mode, index) => {
      if (typeof mode !== 'string' || mode.length > 256 || !MIME.test(mode)) add('INVALID_MEDIA_TYPE', '/' + key + '/' + index);
    });
  }

  const skills = array(card, 'skills', '', true);
  if (skills?.length === 0) add('EMPTY_SKILLS', '/skills');
  const seen = new Set();
  skills?.forEach((skill, index) => {
    const path = '/skills/' + index;
    if (!object(skill)) {
      add('INVALID_FIELD_SHAPE', path);
      return;
    }
    if (typeof skill.id !== 'string' || !SKILL.test(skill.id)) add('INVALID_SKILL_ID', path + '/id');
    else if (seen.has(skill.id)) add('DUPLICATE_SKILL_ID', path + '/id');
    else seen.add(skill.id);
    security(skill, path);
  });
  security(card);
  return { findings };
}

function options(args) {
  let file, profile, allowLocalHttp = false;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--profile' && profile === undefined) {
      profile = args[++i];
      if (!['0.3', '1.0'].includes(profile)) throw new Error();
    } else if (args[i] === '--allow-local-http' && !allowLocalHttp) {
      allowLocalHttp = true;
    } else if (!file && !args[i].startsWith('--')) file = args[i];
    else throw new Error();
  }
  if (!file) throw new Error();
  return { file, profile, allowLocalHttp };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    const { file, profile, allowLocalHttp } = options(args);
    const report = inspect(await read(file), profile, allowLocalHttp);
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_INPUT: expected one bounded local JSON object and supported options');
    process.exitCode = 2;
  }
}
