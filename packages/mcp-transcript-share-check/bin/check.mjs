import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkTranscript} from '../src/index.mjs';

const maxBytes=4*1024*1024;
function readFixture(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    const file=fstatSync(fd);
    if(!file.isFile()||file.size>maxBytes)throw new Error();
    const bytes=Buffer.alloc(maxBytes+1);
    let offset=0;
    while(offset<bytes.length){
      const count=readSync(fd,bytes,offset,bytes.length-offset,null);
      if(count===0)break;
      offset+=count;
    }
    if(offset>maxBytes)throw new Error();
    return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.subarray(0,offset));
  }finally{closeSync(fd);}
}

try{
  const args=process.argv.slice(2);
  const jsonl=args[0]==='--jsonl';
  const [path,extra]=jsonl?args.slice(1):args;
  if(!path||extra!==undefined)throw new Error();
  const {exit,findings}=checkTranscript(readFixture(path),jsonl);
  console.log(JSON.stringify({findings}));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_TRANSCRIPT',line:null}]}));
  process.exitCode=2;
}
