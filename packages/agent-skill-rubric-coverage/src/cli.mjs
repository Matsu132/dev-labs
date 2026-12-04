import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {readRubric,readJudgments,compare} from './check.mjs';

async function load(path){
  const cap=256*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular file');
    const data=Buffer.alloc(cap+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await file.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>cap)throw Error('Input too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size)));
  }finally{await file.close();}
}
let side,report;
try{
  if(process.argv.length!==4||!process.argv[2]||!process.argv[3])throw Error('Expected two files');
  side='rubric';
  const rubric=readRubric(await load(process.argv[2]));
  side='judgments';
  const judgments=readJudgments(await load(process.argv[3]));
  report=compare(rubric,judgments);
  process.exitCode=report.findings.some(row=>row.code!=='OPTIONAL_CHECK_OMITTED')?1:0;
}catch{
  report={matched:null,findings:[{code:'INVALID_FIXTURE',...(side&&{side})}]};
  process.exitCode=2;
}
console.log(JSON.stringify(report,null,2));
