import { readFileSync } from 'node:fs';
const raw = readFileSync(process.argv[2], 'utf8');
const paths: string[] = raw.endsWith('\n') ? raw.slice(0, -1).split('\n') : raw.split('\n');
try {
  process.stdout.write(JSON.stringify(paths.map(row => JSON.parse(row))));
} catch {
  process.stderr.write('INVALID_RECORD\n');
  process.exitCode = 2;
}
