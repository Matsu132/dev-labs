import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkBehavior,type Finding} from './index.js';

const maxFixtureBytes=1024*1024;
const maxBatchFiles=64;
class FixtureTooLarge extends Error {}
function readFixture(path:string):Finding[] {
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    if(!fstatSync(fd).isFile())throw new Error('Expected a regular file');
    const buffer=Buffer.alloc(maxFixtureBytes+1);
    let length=0;
    while(length<buffer.length){
      const read=readSync(fd,buffer,length,buffer.length-length,null);
      if(read===0)break;
      length+=read;
    }
    if(length>maxFixtureBytes)throw new FixtureTooLarge();
    return checkBehavior(JSON.parse(buffer.toString('utf8',0,length)));
  }finally{
    closeSync(fd);
  }
}
const args=process.argv.slice(2);
const policyCodes=new Map([
  ['--require-repeat-evidence','REPEAT_NOT_OBSERVED'],
  ['--require-readonly-declaration','READ_ONLY_UNSPECIFIED'],
]);
const enforcedCodes=new Set<string>();
let duplicatePolicy=false;
for(let code=policyCodes.get(args[0]);code!==undefined;code=policyCodes.get(args[0])){
  if(enforcedCodes.has(code))duplicatePolicy=true;
  enforcedCodes.add(code);
  args.shift();
}
const usage='Usage: check [--require-repeat-evidence] [--require-readonly-declaration]';
const status=(findings:Finding[])=>findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.some(f=>
  f.severity==='error'||enforcedCodes.has(f.code)
)?1:0;
if(duplicatePolicy){
  console.error(usage+' [--batch] <fixture.json> [...]');
  process.exitCode=2;
}else if(args[0]==='--batch'){
  const paths=args.slice(1);
  if(paths.length<2){
    console.error(usage+' --batch <fixture.json> <fixture.json> [...]');
    process.exitCode=2;
  }else if(paths.length>maxBatchFiles){
    console.error('INVALID_BATCH_COUNT');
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
  } catch (error) {
    console.error(error instanceof FixtureTooLarge?'INVALID_FIXTURE':usage+' <fixture.json> (valid JSON required)');
    process.exitCode=2;
  }
}
