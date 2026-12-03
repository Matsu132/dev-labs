import {readFileSync} from 'node:fs';
import {checkBehavior,type Finding} from './index.js';

const readFixture=(path:string)=>checkBehavior(JSON.parse(readFileSync(path,'utf8')));
const args=process.argv.slice(2);
const requireRepeatEvidence=args[0]==='--require-repeat-evidence';
if(requireRepeatEvidence)args.shift();
const status=(findings:Finding[])=>findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>
  f.severity==='error'||(requireRepeatEvidence&&f.code==='REPEAT_NOT_OBSERVED')
)?1:0;
if(args[0]==='--batch'){
  const paths=args.slice(1);
  if(paths.length<2){
    console.error('Usage: check [--require-repeat-evidence] --batch <fixture.json> <fixture.json> [...]');
    process.exitCode=2;
  }else{
    let batchStatus=0;
    const results=paths.map((path,index)=>{
      let findings:Finding[];
      try{findings=readFixture(path);}
      catch{findings=[{severity:'error',code:'INVALID_FIXTURE'}];}
      batchStatus=Math.max(batchStatus,status(findings));
      return {index,findings};
    });
    console.log(JSON.stringify({results},null,2));
    process.exitCode=batchStatus;
  }
}else{
  try {
    if(args.length!==1) throw new Error('Expected fixture path');
    const findings=readFixture(args[0]);
    console.log(JSON.stringify({findings},null,2));
    process.exitCode=status(findings);
  } catch {console.error('Usage: check [--require-repeat-evidence] <fixture.json> (valid JSON required)');process.exitCode=2;}
}
