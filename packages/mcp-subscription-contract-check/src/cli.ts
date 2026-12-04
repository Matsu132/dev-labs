import {closeSync,constants,fstatSync,openSync,readFileSync,readSync} from 'node:fs';
import {checkSubscription} from './index.js';
import {checkInterleavedSubscriptionTrace,checkSavedSubscriptionNotifications,checkSubscriptionLifecycle,checkSubscriptionTrace} from './trace.js';

function readBoundedTraceFixture(path:string):string {
  const maxBytes=256*1024;
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try {
    const file=fstatSync(fd);
    if(!file.isFile()||file.size>maxBytes)throw new Error();
    const bytes=Buffer.alloc(maxBytes+1);
    let offset=0;
    while(offset<bytes.length){
      const read=readSync(fd,bytes,offset,bytes.length-offset,null);
      if(read===0)break;
      offset+=read;
    }
    if(offset>maxBytes)throw new Error();
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset));
  } finally {
    closeSync(fd);
  }
}

function fail(message:string):void {
  console.error(message);
  process.exitCode=2;
}

function readLegacyFixture(path:string):{ok:true;input:unknown}|{ok:false} {
  let source:string;
  try {
    source=readFileSync(path,'utf8');
  } catch {
    fail('Error: could not read fixture file.');
    return {ok:false};
  }
  try {
    return {ok:true,input:JSON.parse(source) as unknown};
  } catch {
    fail('Error: fixture is not valid JSON.');
    return {ok:false};
  }
}

function main(args:string[]):void {
  const requireAllRequested=args[0]==='--require-all-requested';
  const traceEvents=args[0]==='--trace-events';
  const traceRpc=args[0]==='--trace-rpc';
  const traceInterleaved=args[0]==='--trace-interleaved';
  const traceLifecycle=args[0]==='--trace-lifecycle';
  const boundedTrace=traceInterleaved||traceLifecycle;
  const trace=args[0]==='--trace'||traceEvents||traceRpc||boundedTrace;
  if(requireAllRequested||trace) args.shift();
  if(args.length!==1){
    fail('Usage: check [--require-all-requested | --trace | --trace-events | --trace-rpc | --trace-interleaved | --trace-lifecycle] <fixture.json>');
    return;
  }
  let input:unknown;
  if(boundedTrace){
    try {
      input=JSON.parse(readBoundedTraceFixture(args[0]));
    } catch {
      // Preserve the structured INVALID_TRACE report for bounded modes.
      input=undefined;
    }
  } else {
    const result=readLegacyFixture(args[0]);
    if(!result.ok)return;
    input=result.input;
  }
  if(trace){
    const findings=traceInterleaved?checkInterleavedSubscriptionTrace(input):
      traceLifecycle?checkSubscriptionLifecycle(input):
      traceRpc?checkSavedSubscriptionNotifications(input):checkSubscriptionTrace(input,traceEvents);
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=findings.some(f=>f.code.startsWith('INVALID_')||f.code==='UNSUPPORTED_EVENT_TYPE')?2:findings.length?1:0;
  } else {
    const findings=checkSubscription(input);
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>
      f.severity==='error'||(requireAllRequested&&f.code==='REQUEST_NOT_GRANTED')
    )?1:0;
  }
}

main(process.argv.slice(2));
