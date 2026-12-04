import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {checkLlms} from './check.mjs';
const byteLimit=256*1024;

async function readInput(path){
  const handle=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await handle.stat()).isFile())throw Error('Not a regular file');
    const buffer=Buffer.alloc(byteLimit+1);
    let size=0;
    while(size<buffer.length){
      const {bytesRead}=await handle.read(buffer,size,buffer.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>byteLimit)throw Error('Input too large');
    return new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,size));
  }finally{await handle.close();}
}

let findings;
try{
  const args=process.argv.slice(2);
  const strict=args[0]==='--strict';
  const [path]=strict?args.slice(1):args;
  if(args.length!==(strict?2:1)||!path||path.startsWith('-'))throw Error('Invalid arguments');
  findings=checkLlms(await readInput(path),{strict});
  process.exitCode=findings.length?1:0;
}catch{
  findings=[{code:'INVALID_INPUT',line:null,section:null}];
  process.exitCode=2;
}
console.log(JSON.stringify({findings},null,2));
