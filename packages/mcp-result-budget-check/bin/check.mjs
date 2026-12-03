import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkResultBudgets} from '../src/index.mjs';

const maxBytes=8*1024*1024;
function readFixture(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    const file=fstatSync(fd);
    if(!file.isFile()||file.size>maxBytes)throw new Error();
    const bytes=Buffer.alloc(maxBytes+1);
    let offset=0;
    while(offset<bytes.length){
      const read=readSync(fd,bytes,offset,bytes.length-offset,null);
      if(read===0)break;
      offset+=read;
    }
    if(offset>maxBytes)throw new Error();
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset)));
  }finally{closeSync(fd);}
}

try{
  const [file,extra]=process.argv.slice(2);
  if(!file||extra!==undefined)throw new Error();
  const {exit,report}=checkResultBudgets(readFixture(file));
  console.log(JSON.stringify(report));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_FIXTURE'}]}));
  process.exitCode=2;
}
