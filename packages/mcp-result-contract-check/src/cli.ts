import {readFileSync} from 'node:fs';
import {checkCatalogResult, checkResult, type Outcome} from './index.js';

type Source={kind:'schema'; schemaPath:string}|{kind:'catalog'; catalogPath:string; toolName:string};
function parseArgs(args: string[]): { source: Source; resultPath: string; failOnWarning: boolean; redactPaths: boolean; expectedOutcome?: Outcome } | undefined {
  let failOnWarning = false;
  let redactPaths = false;
  let expectedOutcome: Outcome | undefined;
  let source: Source | undefined;
  let index = 0;
  while (index < args.length && args[index]?.startsWith('--')) {
    const flag = args[index++];
    if (flag === '--') break;
    if (flag === '--fail-on-warning' && !failOnWarning) {
      failOnWarning = true;
    } else if (flag === '--redact-paths' && !redactPaths) {
      redactPaths = true;
    } else if (flag === '--expect-outcome' && expectedOutcome === undefined) {
      const value = args[index++];
      if (value !== 'success' && value !== 'tool-error') return;
      expectedOutcome = value;
    } else if (flag === '--from-catalog' && source === undefined) {
      const catalogPath=args[index++];
      const toolName=args[index++];
      if (!catalogPath || !toolName) return;
      source={kind:'catalog',catalogPath,toolName};
    } else {
      return;
    }
  }
  if (source === undefined) {
    const schemaPath=args[index++];
    if (!schemaPath) return;
    source={kind:'schema',schemaPath};
  }
  const [resultPath,...extra] = args.slice(index);
  if (!resultPath || extra.length) return;
  return {source,resultPath,failOnWarning,redactPaths,expectedOutcome};
}

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: check [--fail-on-warning] [--redact-paths] [--expect-outcome success|tool-error] <schema.json|-|--from-catalog catalog.json exact-tool-name> <result.json>');
  process.exitCode=2;
} else {
  const {source,resultPath,failOnWarning,redactPaths,expectedOutcome} = options;
  try {
    const result:unknown=JSON.parse(readFileSync(resultPath,'utf8'));
    const findings=source.kind==='catalog'
      ? checkCatalogResult(JSON.parse(readFileSync(source.catalogPath,'utf8')),source.toolName,result,expectedOutcome)
      : checkResult(source.schemaPath==='-'?undefined:JSON.parse(readFileSync(source.schemaPath,'utf8')),result,expectedOutcome);
    const reportFindings=redactPaths?findings.map(({severity,code})=>({severity,code})):findings;
    console.log(JSON.stringify({findings:reportFindings},null,2));
    process.exitCode=findings.some(f=>f.severity === 'error' || (failOnWarning && f.severity === 'warning')) ? 1 : 0;
  } catch {
    console.error('Invalid arguments, JSON input, or catalog selection');
    process.exitCode=2;
  }
}
