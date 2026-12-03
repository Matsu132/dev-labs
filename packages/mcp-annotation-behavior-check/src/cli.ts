import {readFileSync} from 'node:fs';
import {checkBehavior} from './index.js';
try {
  if(process.argv.length!==3) throw new Error('Expected fixture path');
  const findings=checkBehavior(JSON.parse(readFileSync(process.argv[2],'utf8')));
  console.log(JSON.stringify({findings},null,2));
  process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>f.severity==='error')?1:0;
} catch {console.error('Usage: check <fixture.json> (valid JSON required)');process.exitCode=2;}
