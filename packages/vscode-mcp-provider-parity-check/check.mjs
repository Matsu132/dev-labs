#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_IDS = 512;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validId = value => typeof value === 'string' && value.length <= 256 && value.trim().length > 0 &&
  value.trim() === value && value.isWellFormed() && !/[\u0000-\u001f\u007f]/u.test(value);

async function read(path) {
  let fd;
  try {
    fd = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await fd.stat()).isFile()) return { invalid: 'INPUT_UNREADABLE' };
    const buf = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buf.length) {
      const {bytesRead} = await fd.read(buf, length, buf.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) return { invalid: 'INPUT_TOO_LARGE' };
    try {
      return { value: JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(buf.subarray(0,length))) };
    } catch {
      return { invalid: 'INVALID_JSON' };
    }
  } catch {
    return { invalid: 'INPUT_UNREADABLE' };
  } finally {
    await fd?.close();
  }
}

function inspect(manifest, registrations) {
  if (!object(manifest) || (Object.hasOwn(manifest,'contributes') && !object(manifest.contributes))) {
    return { invalid: 'INVALID_EXTENSION_MANIFEST', input: 'manifest' };
  }
  const contributes = manifest.contributes ?? {};
  const declared = Object.hasOwn(contributes, 'mcpServerDefinitionProviders') ? contributes.mcpServerDefinitionProviders : [];
  if (!Array.isArray(declared) || declared.length > MAX_IDS) {
    return { invalid: 'INVALID_PROVIDER_DECLARATIONS', input: 'manifest' };
  }
  if (!object(registrations) || !Array.isArray(registrations.providerIds) || registrations.providerIds.length > MAX_IDS) {
    return { invalid: 'INVALID_REGISTRATION_INVENTORY', input: 'registrations' };
  }
  const findings = [];
  const declarationIds = new Map();
  const registrationIds = new Map();
  for (const [i,row] of declared.entries()) {
    const declaration = i + 1;
    if (!object(row) || !validId(row.id)) findings.push({ code:'INVALID_DECLARATION_ID', declaration });
    else if (declarationIds.has(row.id)) {
      findings.push({ code:'DUPLICATE_DECLARATION_ID', declaration, firstDeclaration:declarationIds.get(row.id) });
    } else declarationIds.set(row.id,declaration);
  }
  for (const [i,id] of registrations.providerIds.entries()) {
    const registration = i + 1;
    if (!validId(id)) findings.push({ code:'INVALID_REGISTRATION_ID', registration });
    else if (registrationIds.has(id)) {
      findings.push({ code:'DUPLICATE_REGISTRATION_ID', registration, firstRegistration:registrationIds.get(id) });
    } else registrationIds.set(id,registration);
  }
  let matched = 0;
  for (const [id,declaration] of declarationIds) {
    if (registrationIds.has(id)) matched++;
    else findings.push({ code:'DECLARED_PROVIDER_NOT_IN_REGISTRATION_INVENTORY', declaration });
  }
  for (const [id,registration] of registrationIds) {
    if (!declarationIds.has(id)) findings.push({ code:'REGISTRATION_MISSING_DECLARATION', registration });
  }
  return { declared:declarationIds.size, registered:registrationIds.size, matched, findings };
}

function emit(value, status) {
  console.log(JSON.stringify(value, null, 2));
  process.exitCode = status;
}
const args = process.argv.slice(2);
if (args.length !== 2) emit({ findings:[{code:'INVALID_USAGE'}] },2);
else {
  try {
    const a = await read(args[0]);
    const b = a.invalid ? {} : await read(args[1]);
    const result = a.invalid ? {...a,input:'manifest'} : b.invalid ? {...b,input:'registrations'} : inspect(a.value,b.value);
    if (result.invalid) emit({findings:[{code:result.invalid,input:result.input}]},2);
    else emit(result, result.findings.length ? 1 : 0);
  } catch {
    emit({ findings:[{code:'INPUT_UNREADABLE'}] },2);
  }
}
