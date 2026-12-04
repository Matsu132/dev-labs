import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {compare,readSnapshot} from './check.mjs';

async function load(path){
  const max=512*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected saved snapshot file');
    const buffer=Buffer.alloc(max+1);
    let size=0;
    while(size<buffer.length){
      const {bytesRead}=await file.read(buffer,size,buffer.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)throw Error('Snapshot too large');
    return readSnapshot(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,size))));
  }finally{await file.close();}
}

let side;
let report;
try{
  if(process.argv.length!==4||!process.argv[2]||!process.argv[3])throw Error('Expected two files');
  side='authored';
  const authored=await load(process.argv[2]);
  side='catalog';
  const catalog=await load(process.argv[3]);
  report=compare(authored,catalog);
  process.exitCode=report.findings.length?1:0;
}catch{
  report={paired:null,findings:[{code:'INVALID_SNAPSHOT',...(side&&{side})}]};
  process.exitCode=2;
}
console.log(JSON.stringify(report,null,2));
