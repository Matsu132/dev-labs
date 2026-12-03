import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {lintRegistration} from '../src/index.mjs';
const maxBytes=1024*1024;

function readExport(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    const file=fstatSync(fd);
    if(!file.isFile()||file.size>maxBytes)throw new Error();
    const buffer=Buffer.alloc(maxBytes+1);
    let offset=0;
    while(offset<buffer.length){
      const count=readSync(fd,buffer,offset,buffer.length-offset,null);
      if(count===0)break;
      offset+=count;
    }
    if(offset>maxBytes)throw new Error();
    return JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer.subarray(0,offset)));
  }finally{closeSync(fd);}
}
try{
  const [path,extra]=process.argv.slice(2);
  if(!path||extra!==undefined)throw new Error();
  const {exit,findings}=lintRegistration(readExport(path));
  console.log(JSON.stringify({findings}));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_EXPORT'}]}));
  process.exitCode=2;
}
