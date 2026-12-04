import {checkReferences} from './check.mjs';
let findings;
try{
  if(process.argv.length!==3||!process.argv[2])throw Error('Expected one skill root');
  findings=await checkReferences(process.argv[2]);
  process.exitCode=findings.length?1:0;
}catch{
  findings=[{code:'INVALID_FIXTURE'}];
  process.exitCode=2;
}
console.log(JSON.stringify({findings},null,2));
