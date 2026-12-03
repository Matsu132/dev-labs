#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {lintCatalog} from './lint.js';

type Format = 'text' | 'json';
function parseArgs(args: string[]): {file: string; format: Format} | undefined {
  let file: string | undefined;
  let format: Format | undefined;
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
    if (file !== undefined || (flags && arg.startsWith('-'))) return;
    file = arg;
  }
  return file ? {file, format: format ?? 'text'} : undefined;
}

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: node dist/cli.js [--format text|json] <catalog.json>');
  process.exit(2);
}

try {
  const data = JSON.parse(await readFile(options.file, 'utf8'));
  const findings = lintCatalog(data);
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
