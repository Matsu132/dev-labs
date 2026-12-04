import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {compare,readRequirements,readFeatures} from './check.mjs';

async function load(path){
  const cap=256*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular input');
    const data=Buffer.alloc(cap+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await file.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>cap)throw Error('File too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size)));
  }finally{await file.close();}
}

let side,report;
try{
  if(process.argv.length!==4||!process.argv[2]||!process.argv[3])throw Error('Expected two explicit fixture paths');
  side='requirements';
  const requirements=readRequirements(await load(process.argv[2]));
  side='features';
  const features=readFeatures(await load(process.argv[3]));
  report=compare(requirements,features);
  process.exitCode=report.allRequiredSupported?0:1;
}catch{
  report={code:'INVALID_FIXTURE',...(side&&{side})};
  process.exitCode=2;
}
console.log(JSON.stringify(report,null,2));
