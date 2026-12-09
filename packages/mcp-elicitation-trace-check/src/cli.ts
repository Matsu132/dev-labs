import { readFile } from 'node:fs/promises';
import { checkTrace } from './index.js';

const path = process.argv[2];
if (!path || process.argv.length !== 3) {
  process.stderr.write('Usage: mcp-elicitation-trace-check <trace.jsonl>\n');
  process.exitCode = 2;
} else {
  try {
    const input = await readFile(path, 'utf8');
    if (Buffer.byteLength(input, 'utf8') > 5 * 1024 * 1024) {
      throw new Error('Input exceeds 5 MiB');
    }
    const report = checkTrace(input);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    process.exitCode = report.findings.length === 0 ? 0 : 1;
  } catch {
    process.stderr.write('Unable to read or validate the local trace file.\n');
    process.exitCode = 2;
  }
}
