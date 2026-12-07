import { readFile } from 'node:fs/promises';
import { analyzeTrace } from './dist/index.js';

const path = process.argv[2];
if (!path) {
  console.error('Usage: npm run check -- <trace.jsonl>');
  process.exit(2);
}
try {
  const content = await readFile(path, 'utf8');
  const records = content.split(/\\r?\\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
  const findings = analyzeTrace(records);
  console.log(JSON.stringify({ findings }, null, 2));
  process.exitCode = findings.some((item) => item.code.startsWith('INVALID_')) ? 2 : findings.some((item) => item.severity === 'error') ? 1 : 0;
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Unable to read trace');
  process.exitCode = 2;
}
