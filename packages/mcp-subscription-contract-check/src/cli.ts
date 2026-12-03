import {readFileSync} from 'node:fs';
import {checkSubscription} from './index.js';
import {checkSavedSubscriptionNotifications,checkSubscriptionTrace} from './trace.js';

try {
  const args=process.argv.slice(2);
  const requireAllRequested=args[0]==='--require-all-requested';
  const traceEvents=args[0]==='--trace-events';
  const traceRpc=args[0]==='--trace-rpc';
  const trace=args[0]==='--trace'||traceEvents||traceRpc;
  if(requireAllRequested||trace) args.shift();
  if(args.length!==1) throw new Error('Expected fixture path');
  const input:unknown=JSON.parse(readFileSync(args[0],'utf8'));
  if(trace){
    const findings=traceRpc?checkSavedSubscriptionNotifications(input):checkSubscriptionTrace(input,traceEvents);
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=findings.some(f=>f.code.startsWith('INVALID_')||f.code==='UNSUPPORTED_EVENT_TYPE')?2:findings.length?1:0;
  } else {
    const findings=checkSubscription(input);
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>
      f.severity==='error'||(requireAllRequested&&f.code==='REQUEST_NOT_GRANTED')
    )?1:0;
  }
} catch {console.error('Usage: check [--require-all-requested | --trace | --trace-events | --trace-rpc] <fixture.json>');process.exitCode=2;}
