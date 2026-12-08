import { readFile } from 'node:fs/promises';
import { checkDrainTrace } from './check.js';

const path = process.argv[2];
if (!path) {
  process.stderr.write('Usage: mcp-handler-drain-check <trace.jsonl>\n');
  process.exitCode = 2;
} else {
  try {
    const content = await readFile(path, 'utf8');
    const diagnostics = checkDrainTrace(content.split(/\r?\n/u));
    for (const item of diagnostics) {
      process.stdout.write(`${item.line}: ${item.code}: ${item.message}\n`);
    }
    if (diagnostics.length === 0) process.stdout.write('No drain lifecycle issues found.\n');
    process.exitCode = diagnostics.length > 0 ? 1 : 0;
  } catch (error) {
    process.stderr.write(`Unable to read trace: ${error instanceof Error ? error.message : 'unknown error'}\n`);
    process.exitCode = 2;
  }
}
