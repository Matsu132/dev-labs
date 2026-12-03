import {readFileSync} from 'node:fs';
import {checkRoutes,compareRoutes} from './index.js';
try {
 const [first,second]=process.argv.slice(2);
 const compare=first==='--compare';
 if(process.argv.length!==(compare?4:3))throw new Error();
 const fixture:unknown=JSON.parse(readFileSync(compare?second:first,'utf8'));
 const findings=compare?compareRoutes(fixture):checkRoutes(fixture);
 console.log(JSON.stringify({findings},null,2));
 process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.length?1:0;
}catch{console.error(process.argv[2]==='--compare'?'Usage: check --compare <fixture.json>':'Usage: check <fixture.json>');process.exitCode=2;}
