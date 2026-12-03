#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {toSarif} from './sarif.js';
import {catalogGroups, lintCatalog, type OutputSchemaProfile} from './lint.js';

const STDIN_LIMIT_BYTES = 1_048_576;
class StdinLimitError extends Error {}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.byteLength;
    if (bytes > STDIN_LIMIT_BYTES) throw new StdinLimitError();
    chunks.push(buffer);
  }
  return new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(Buffer.concat(chunks, bytes));
}

type Format = 'text' | 'json' | 'sarif';
type InputFormat = 'snapshot' | 'inspector-json';
type CatalogGroup = typeof catalogGroups[number];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function inspectorResult(value: unknown): Record<string, unknown> {
  if (!isRecord(value) || !Object.hasOwn(value, 'result') || !isRecord(value.result)) {
    throw new Error('Expected an Inspector JSON envelope with a result object');
  }
  const result = value.result;
  const groups = catalogGroups.filter(group => Object.hasOwn(result, group));
  if (!groups.length || groups.some(group => !Array.isArray(result[group]))) {
    throw new Error('Expected tools, resources, prompts, or resourceTemplates arrays inside the Inspector result');
  }
  return result;
}

function parseArgs(args: string[]): {file: string; format: Format; inputFormat: InputFormat; profile: OutputSchemaProfile; portableToolNames: boolean; checkIcons: boolean; expectedGroup?: CatalogGroup} | undefined {
  let file: string | undefined;
  let format: Format | undefined;
  let inputFormat: InputFormat | undefined;
  let profile: OutputSchemaProfile | undefined;
  let portableToolNames = false;
  let checkIcons = false;
  let expectedGroup: CatalogGroup | undefined;
  let flags = true;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (flags && arg === '--') { flags = false; continue; }
    if (flags && arg === '--format') {
      const value = args[++i];
      if (format !== undefined || (value !== 'json' && value !== 'text' && value !== 'sarif')) return;
      format = value;
      continue;
    }
    if (flags && arg === '--input-format') {
      const value = args[++i];
      if (inputFormat !== undefined || (value !== 'snapshot' && value !== 'inspector-json')) return;
      inputFormat = value;
      continue;
    }
    if (flags && arg === '--output-schema-profile') {
      const value = args[++i];
      if (profile !== undefined || (value !== 'legacy' && value !== '2026-07-28')) return;
      profile = value;
      continue;
    }
    if (flags && arg === '--check-icons') {
      if (checkIcons) return;
      checkIcons = true;
      continue;
    }
    if (flags && arg === '--portable-tool-names') {
      if (portableToolNames) return;
      portableToolNames = true;
      continue;
    }
    if (flags && arg === '--expect-group') {
      const value = catalogGroups.find(group => group === args[i + 1]);
      if (expectedGroup !== undefined || value === undefined) return;
      expectedGroup = value;
      i++;
      continue;
    }
    if (file !== undefined || (flags && arg !== '-' && arg.startsWith('-'))) return;
    file = arg;
  }
  return file ? {file, format: format ?? 'text', inputFormat: inputFormat ?? 'snapshot', profile: profile ?? 'legacy', portableToolNames, checkIcons, expectedGroup} : undefined;
}

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: node dist/cli.js [--format text|json|sarif] [--input-format snapshot|inspector-json] [--output-schema-profile legacy|2026-07-28] [--portable-tool-names] [--check-icons] [--expect-group tools|resources|prompts|resourceTemplates] <catalog.json|->');
  process.exit(2);
}

const fromStdin = options.file === '-';
let reading = true;
try {
  const source = fromStdin ? await readStdin() : await readFile(options.file, 'utf8');
  reading = false;
  const data: unknown = JSON.parse(source);
  const catalog = options.inputFormat === 'inspector-json' ? inspectorResult(data) : data;
  const findings = lintCatalog(catalog, options.profile, {portableToolNames: options.portableToolNames, checkIcons: options.checkIcons});
  const expected = options.expectedGroup;
  if (expected && isRecord(catalog)) {
    const groups = catalogGroups.filter(group => Object.hasOwn(catalog, group));
    if (groups.length !== 1 || groups[0] !== expected) {
      findings.push({code: 'EXPECTED_GROUP', path: `$.${expected}`, message: 'Expected this as the only catalog group'});
    }
  }
  if (options.format === 'json') {
    console.log(JSON.stringify({findings}));
  } else if (options.format === 'sarif') {
    console.log(JSON.stringify(toSarif(findings)));
  } else {
    for (const finding of findings) console.log(`${finding.code} ${finding.path}: ${finding.message}`);
    if (!findings.length) console.log('Catalog lint passed');
  }
  process.exitCode = findings.length ? 1 : 0;
} catch (error) {
  if (fromStdin) {
    console.error(error instanceof StdinLimitError
      ? 'Unable to parse stdin catalog: input exceeds 1048576 bytes'
      : 'Unable to parse stdin catalog: expected a readable UTF-8 JSON document in the selected input format');
  } else {
    console.error(reading
      ? 'Unable to read catalog file'
      : 'Unable to parse catalog file: expected JSON in the selected input format');
  }
  process.exitCode = 2;
}
