import {readFileSync} from 'node:fs';
import {checkCatalogResult, checkResult, type Outcome} from './index.js';

type Source={kind:'schema'; schemaPath:string}|{kind:'catalog'; catalogPath:string; toolName:string};
function parseArgs(args: string[]): { source: Source; resultPath: string; failOnWarning: boolean; redactPaths: boolean; jsonRpcResult: boolean; expectedOutcome?: Outcome } | undefined {
  let failOnWarning = false;
  let redactPaths = false;
  let jsonRpcResult = false;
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
    } else if (flag === '--jsonrpc-result' && !jsonRpcResult) {
      jsonRpcResult = true;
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
  return {source,resultPath,failOnWarning,redactPaths,jsonRpcResult,expectedOutcome};
}

const record=(value:unknown):value is Record<string,unknown>=>
  typeof value==='object'&&value!==null&&!Array.isArray(value);
class ResponseError extends Error {
  constructor(readonly code:'INVALID_RPC_RESPONSE'|'RPC_ERROR_RESPONSE'){super(code);}
}
function extractResult(value:unknown):Record<string,unknown>{
  if(!record(value)||value.jsonrpc!=='2.0'||!Object.hasOwn(value,'id')||Object.hasOwn(value,'method')){
    throw new ResponseError('INVALID_RPC_RESPONSE');
  }
  const resultPresent=Object.hasOwn(value,'result');
  const errorPresent=Object.hasOwn(value,'error');
  const validId=typeof value.id==='string'||(typeof value.id==='number'&&Number.isSafeInteger(value.id));
  if(errorPresent&&!resultPresent&&(validId||value.id===null)&&record(value.error)&&
     Number.isSafeInteger(value.error.code)&&typeof value.error.message==='string'){
    throw new ResponseError('RPC_ERROR_RESPONSE');
  }
  if(!validId||!resultPresent||errorPresent||!record(value.result))throw new ResponseError('INVALID_RPC_RESPONSE');
  return value.result;
}

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: check [--fail-on-warning] [--redact-paths] [--jsonrpc-result] [--expect-outcome success|tool-error] <schema.json|-|--from-catalog catalog.json exact-tool-name> <result.json>');
  process.exitCode=2;
} else {
  const {source,resultPath,failOnWarning,redactPaths,jsonRpcResult,expectedOutcome} = options;
  try {
    const input:unknown=JSON.parse(readFileSync(resultPath,'utf8'));
    const result=jsonRpcResult?extractResult(input):input;
    const findings=source.kind==='catalog'
      ? checkCatalogResult(JSON.parse(readFileSync(source.catalogPath,'utf8')),source.toolName,result,expectedOutcome)
      : checkResult(source.schemaPath==='-'?undefined:JSON.parse(readFileSync(source.schemaPath,'utf8')),result,expectedOutcome);
    const reportFindings=redactPaths||jsonRpcResult?findings.map(({severity,code})=>({severity,code})):findings;
    console.log(JSON.stringify({findings:reportFindings},null,2));
    process.exitCode=findings.some(f=>f.severity === 'error' || (failOnWarning && f.severity === 'warning')) ? 1 : 0;
  } catch (error) {
    console.error(error instanceof ResponseError?error.code:'Invalid arguments, JSON input, or catalog selection');
    process.exitCode=2;
  }
}
