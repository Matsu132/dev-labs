import {closeSync,constants,fstatSync,openSync,readFileSync,readSync} from 'node:fs';
import {checkCatalogResult, checkResult, prepareCatalogCheck, type Finding, type Outcome} from './index.js';

const maxBatchFiles=64;
const maxBatchInputBytes=1024*1024;

type Source={kind:'schema'; schemaPath:string}|{kind:'catalog'; catalogPath:string; toolName:string};
function parseArgs(args: string[]): { source: Source; resultPaths: string[]; batch: boolean; failOnWarning: boolean; redactPaths: boolean; jsonRpcResult: boolean; checkContentBlockShapes: boolean; checkResourceBlockShapes: boolean; expectedOutcome?: Outcome } | undefined {
  let batch = false;
  let failOnWarning = false;
  let redactPaths = false;
  let jsonRpcResult = false;
  let checkContentBlockShapes = false;
  let checkResourceBlockShapes = false;
  let expectedOutcome: Outcome | undefined;
  let source: Source | undefined;
  let index = 0;
  while (index < args.length && args[index]?.startsWith('--')) {
    const flag = args[index++];
    if (flag === '--') break;
    if (flag === '--fail-on-warning' && !failOnWarning) {
      failOnWarning = true;
    } else if (flag === '--batch' && !batch) {
      batch = true;
    } else if (flag === '--redact-paths' && !redactPaths) {
      redactPaths = true;
    } else if (flag === '--jsonrpc-result' && !jsonRpcResult) {
      jsonRpcResult = true;
    } else if (flag === '--check-content-block-shapes' && !checkContentBlockShapes) {
      checkContentBlockShapes = true;
    } else if (flag === '--check-resource-block-shapes' && !checkResourceBlockShapes) {
      checkResourceBlockShapes = true;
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
  const resultPaths=args.slice(index);
  if(resultPaths.some(path=>!path)||(!batch&&resultPaths.length!==1)||
     (batch&&(resultPaths.length<2||resultPaths.length>maxBatchFiles)))return;
  return {source,resultPaths,batch,failOnWarning,redactPaths,jsonRpcResult,checkContentBlockShapes,checkResourceBlockShapes,expectedOutcome};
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

function readBatchJson(path:string):unknown {
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    if(!fstatSync(fd).isFile())throw new Error('Expected a regular file');
    const buffer=Buffer.alloc(maxBatchInputBytes+1);
    let length=0;
    while(length<buffer.length){
      const count=readSync(fd,buffer,length,buffer.length-length,null);
      if(count===0)break;
      length+=count;
    }
    if(length>maxBatchInputBytes)throw new Error('Batch input too large');
    return JSON.parse(buffer.toString('utf8',0,length));
  }finally{
    closeSync(fd);
  }
}

const redact=(findings:Finding[])=>findings.map(({severity,code})=>({severity,code}));
const failed=(findings:Finding[],failOnWarning:boolean)=>
  findings.some(f=>f.severity==='error'||(failOnWarning&&f.severity==='warning'));

const options = parseArgs(process.argv.slice(2));
if (!options) {
  console.error('Usage: check [--fail-on-warning] [--redact-paths] [--jsonrpc-result] [--check-content-block-shapes] [--check-resource-block-shapes] [--batch] [--expect-outcome success|tool-error] <schema.json|-|--from-catalog catalog.json exact-tool-name> <result.json> [...]');
  process.exitCode=2;
} else {
  const {source,resultPaths,batch,failOnWarning,redactPaths,jsonRpcResult,checkContentBlockShapes,checkResourceBlockShapes,expectedOutcome} = options;
  const checkOptions={checkContentBlockShapes,checkResourceBlockShapes};
  try {
    if(batch){
      const check=source.kind==='catalog'
        ? prepareCatalogCheck(readBatchJson(source.catalogPath),source.toolName,expectedOutcome,checkOptions)
        : ((schema:unknown)=>(value:unknown)=>checkResult(schema,value,expectedOutcome,checkOptions))(
          source.schemaPath==='-'?undefined:readBatchJson(source.schemaPath));
      let status=0;
      const results=resultPaths.map((path,index)=>{
        let findings:Finding[];
        try{
          const input=readBatchJson(path);
          findings=check(jsonRpcResult?extractResult(input):input);
          if(failed(findings,failOnWarning))status=Math.max(status,1);
        }catch(error){
          status=2;
          findings=[{severity:'error',code:error instanceof ResponseError?error.code:'INVALID_INPUT'}];
        }
        return {index,findings:redact(findings)};
      });
      console.log(JSON.stringify({results},null,2));
      process.exitCode=status;
    }else{
      const input:unknown=JSON.parse(readFileSync(resultPaths[0],'utf8'));
      const result=jsonRpcResult?extractResult(input):input;
      const findings=source.kind==='catalog'
        ? checkCatalogResult(JSON.parse(readFileSync(source.catalogPath,'utf8')),source.toolName,result,expectedOutcome,checkOptions)
        : checkResult(source.schemaPath==='-'?undefined:JSON.parse(readFileSync(source.schemaPath,'utf8')),result,expectedOutcome,checkOptions);
      const reportFindings=redactPaths||jsonRpcResult?redact(findings):findings;
      console.log(JSON.stringify({findings:reportFindings},null,2));
      process.exitCode=failed(findings,failOnWarning)?1:0;
    }
  } catch (error) {
    console.error(error instanceof ResponseError?error.code:'Invalid arguments, JSON input, or catalog selection');
    process.exitCode=2;
  }
}
