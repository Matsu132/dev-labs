import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkKnowledgeGraph} from '../src/index.mjs';

const maxBytes=4*1024*1024;
function readFixture(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    const file=fstatSync(fd);
    if(!file.isFile()||file.size>maxBytes)throw new Error();
    const data=Buffer.alloc(maxBytes+1);
    let offset=0;
    while(offset<data.length){
      const read=readSync(fd,data,offset,data.length-offset,null);
      if(read===0)break;
      offset+=read;
    }
    if(offset>maxBytes)throw new Error();
    return JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data.subarray(0,offset)));
  }finally{closeSync(fd);}
}

try{
  const [path,extra]=process.argv.slice(2);
  if(!path||extra!==undefined)throw new Error();
  const {exit,findings}=checkKnowledgeGraph(readFixture(path));
  console.log(JSON.stringify({findings}));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_FIXTURE'}]}));
  process.exitCode=2;
}
