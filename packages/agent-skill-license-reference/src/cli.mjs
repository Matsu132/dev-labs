import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {checkLicense} from './check.mjs';

async function readMetadata(path){
  const cap=8*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular fixture metadata');
    const data=Buffer.alloc(cap+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await file.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>cap)throw Error('Fixture metadata too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size)));
  }finally{await file.close();}
}

let status;
try{
  if(process.argv.length!==4||!process.argv[2]||!process.argv[3])throw Error('Expected metadata and root');
  status=await checkLicense(await readMetadata(process.argv[2]),process.argv[3]);
  process.exitCode=['NOT_A_FILE_REFERENCE','LICENSE_FILE_PRESENT'].includes(status)?0:1;
}catch{
  status='INVALID_FIXTURE';
  process.exitCode=2;
}
console.log(JSON.stringify({status}));
