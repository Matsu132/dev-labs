import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {checkPaths} from './check.mjs';

async function load(path){
  const max=256*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular fixture');
    const data=Buffer.alloc(max+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await file.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)throw Error('Fixture too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size)));
  }finally{await file.close();}
}
let findings;
try{
  if(process.argv.length!==3||!process.argv[2])throw Error('Expected one fixture');
  findings=checkPaths(await load(process.argv[2]));
  process.exitCode=findings.length?1:0;
}catch{
  findings=[{code:'INVALID_FIXTURE'}];process.exitCode=2;
}
console.log(JSON.stringify({findings},null,2));
