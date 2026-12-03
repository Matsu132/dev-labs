import {readFileSync} from 'node:fs';
import {checkResult} from './index.js';

const args = process.argv.slice(2);
const failOnWarning = args[0] === '--fail-on-warning';
const [schemaPath,resultPath,...extra] = failOnWarning ? args.slice(1) : args;
if (!schemaPath || !resultPath || extra.length) {
  console.error('Usage: check [--fail-on-warning] <schema.json|-> <result.json>');
  process.exitCode=2;
} else {
  try {
    const findings = checkResult(schemaPath === '-' ? undefined : JSON.parse(readFileSync(schemaPath,'utf8')),JSON.parse(readFileSync(resultPath,'utf8')));
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=findings.some(f=>f.severity === 'error' || (failOnWarning && f.severity === 'warning')) ? 1 : 0;
  } catch {
    console.error('Invalid arguments or unreadable JSON input');
    process.exitCode=2;
  }
}
