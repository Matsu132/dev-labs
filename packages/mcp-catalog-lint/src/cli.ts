#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {catalogGroups, lintCatalog} from './lint.js';

type Format = 'text' | 'json';
type InputFormat = 'snapshot' | 'inspector-json';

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

function parseArgs(args: string[]): {file: string; format: Format; inputFormat: InputFormat} | undefined {
  let file: string | undefined;
  let format: Format | undefined;
  let inputFormat: InputFormat | undefined;
  let flags = true;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (flags && arg === '--') { flags = false; continue; }
    if (flags && arg === '--format') {
      const value = args[++i];
      if (format !== undefined || (value !== 'json' && value !== 'text')) return;
      format = value;
      continue;
    }
    if (flags && arg === '--input-format') {
      const value = args[++i];
      if (inputFormat !== undefined || (value !== 'snapshot' && value !== 'inspector-json')) return;
      inputFormat = value;
      continue;
    }
    if (file !== undefined || (flags && arg.startsWith('-'))) return;
    file = arg;
  }
  return file ? {file, format: format ?? 'text', inputFormat: inputFormat ?? 'snapshot'} : undefined;
}

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: node dist/cli.js [--format text|json] [--input-format snapshot|inspector-json] <catalog.json>');
  process.exit(2);
}

try {
  const data: unknown = JSON.parse(await readFile(options.file, 'utf8'));
  const findings = lintCatalog(options.inputFormat === 'inspector-json' ? inspectorResult(data) : data);
  if (options.format === 'json') {
    console.log(JSON.stringify({findings}));
  } else {
    for (const finding of findings) console.log(`${finding.code} ${finding.path}: ${finding.message}`);
    if (!findings.length) console.log('Catalog lint passed');
  }
  process.exitCode = findings.length ? 1 : 0;
} catch (error) {
  console.error('Unable to parse catalog:', error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
