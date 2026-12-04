import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {classify,readSnapshot} from './check.mjs';

async function load(path){
  const cap=8*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular saved snapshot');
    const data=Buffer.alloc(cap+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await file.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>cap)throw Error('Snapshot too large');
    return readSnapshot(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size))));
  }finally{await file.close();}
}

let side;
let report;
try{
  if(process.argv.length!==4||!process.argv[2]||!process.argv[3])throw Error('Expected two paths');
  side='before';
  const before=await load(process.argv[2]);
  side='after';
  const after=await load(process.argv[3]);
  report={classification:classify(before,after)};
}catch{
  report={code:'INVALID_SNAPSHOT',...(side&&{side})};
  process.exitCode=2;
}
console.log(JSON.stringify(report));
