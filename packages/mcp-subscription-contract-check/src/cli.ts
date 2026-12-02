import {readFileSync} from 'node:fs';
import {checkSubscription} from './index.js';
try {
  if(process.argv.length!==3) throw new Error('Expected fixture path');
  const findings=checkSubscription(JSON.parse(readFileSync(process.argv[2],'utf8')));
  console.log(JSON.stringify({findings},null,2));
  process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>f.severity==='error')?1:0;
} catch {console.error('Usage: check <fixture.json>');process.exitCode=2;}
