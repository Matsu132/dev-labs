import {readFileSync} from 'node:fs';
import {checkResult, type Outcome} from './index.js';

function parseArgs(args: string[]): { schemaPath: string; resultPath: string; failOnWarning: boolean; expectedOutcome?: Outcome } | undefined {
  let failOnWarning = false;
  let expectedOutcome: Outcome | undefined;
  let index = 0;
  while (index < args.length && args[index]?.startsWith('--')) {
    const flag = args[index++];
    if (flag === '--') break;
    if (flag === '--fail-on-warning' && !failOnWarning) {
      failOnWarning = true;
    } else if (flag === '--expect-outcome' && expectedOutcome === undefined) {
      const value = args[index++];
      if (value !== 'success' && value !== 'tool-error') return;
      expectedOutcome = value;
    } else {
      return;
    }
  }
  const [schemaPath,resultPath,...extra] = args.slice(index);
  if (!schemaPath || !resultPath || extra.length) return;
  return {schemaPath,resultPath,failOnWarning,expectedOutcome};
}

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: check [--fail-on-warning] [--expect-outcome success|tool-error] <schema.json|-> <result.json>');
  process.exitCode=2;
} else {
  const {schemaPath,resultPath,failOnWarning,expectedOutcome} = options;
  try {
    const findings = checkResult(schemaPath === '-' ? undefined : JSON.parse(readFileSync(schemaPath,'utf8')),JSON.parse(readFileSync(resultPath,'utf8')),expectedOutcome);
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=findings.some(f=>f.severity === 'error' || (failOnWarning && f.severity === 'warning')) ? 1 : 0;
  } catch {
    console.error('Invalid arguments or unreadable JSON input');
    process.exitCode=2;
  }
}
