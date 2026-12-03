import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkFixture} from '../src/check-fixture.mjs';

const maxBytes=128*1024;
function readLocal(path){
 try{
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
   const stat=fstatSync(fd);
   if(!stat.isFile()||stat.size>maxBytes)return;
   const bytes=Buffer.alloc(maxBytes+1);
   let offset=0;
   while(offset<bytes.length){
    const count=readSync(fd,bytes,offset,bytes.length-offset,null);
    if(count===0)break;
    offset+=count;
   }
   if(offset>maxBytes)return;
   return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset)));
  }finally{closeSync(fd);}
 }catch{return;}
}

const args=process.argv.slice(2);
const result=args.length===1&&args[0]?checkFixture(readLocal(args[0])):
 {exit:2,findings:[{code:'INVALID_ARGUMENTS'}]};
console.log(JSON.stringify({findings:result.findings},null,2));
process.exitCode=result.exit;
