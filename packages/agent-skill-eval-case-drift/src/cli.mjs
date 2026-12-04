import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {readCases,compare} from './check.mjs';

async function load(path){
  const limit=256*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular file');
    const buffer=Buffer.alloc(limit+1);
    let size=0;
    while(size<buffer.length){
      const {bytesRead}=await file.read(buffer,size,buffer.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>limit)throw Error('File too large');
    return readCases(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,size))));
  }finally{await file.close();}
}

let side,report;
try{
  if(process.argv.length!==4||!process.argv[2]||!process.argv[3])throw Error('Expected two case file paths');
  side='before';
  const before=await load(process.argv[2]);
  side='after';
  const after=await load(process.argv[3]);
  report=compare(before,after);
  process.exitCode=report.paired===null?2:report.findings.length?1:0;
}catch{
  report={paired:null,findings:[{code:'INVALID_CASE_FILE',...(side&&{side})}]};
  process.exitCode=2;
}
console.log(JSON.stringify(report,null,2));
