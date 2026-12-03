import {readFileSync} from 'node:fs';
import {checkSubscription} from './index.js';

try {
  const args=process.argv.slice(2);
  const requireAllRequested=args[0]==='--require-all-requested';
  if(requireAllRequested) args.shift();
  if(args.length!==1) throw new Error('Expected fixture path');
  const findings=checkSubscription(JSON.parse(readFileSync(args[0],'utf8')));
  console.log(JSON.stringify({findings},null,2));
  process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>
    f.severity==='error'||(requireAllRequested&&f.code==='REQUEST_NOT_GRANTED')
  )?1:0;
} catch {console.error('Usage: check [--require-all-requested] <fixture.json>');process.exitCode=2;}
