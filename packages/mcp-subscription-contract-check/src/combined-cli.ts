import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkCombinedSubscription} from './combined.js';

const maxBytes=256*1024;
function readFixture(path:string):unknown{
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
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset))) as unknown;
  }finally{
    closeSync(fd);
  }
}

try{
  const [path,extra]=process.argv.slice(2);
  if(!path||extra!==undefined)throw new Error();
  const {exit,findings}=checkCombinedSubscription(readFixture(path));
  console.log(JSON.stringify({findings}));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_FIXTURE',row:null}]}));
  process.exitCode=2;
}
