import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkClientConfig} from '../src/index.mjs';

const maxBytes=1024*1024;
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
  const [path,extra]=process.argv.slice(2);
  if(!path||extra!==undefined)throw new Error();
  const {exit,findings}=checkClientConfig(readFixture(path));
  console.log(JSON.stringify({findings}));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_CONFIG'}]}));
  process.exitCode=2;
}
