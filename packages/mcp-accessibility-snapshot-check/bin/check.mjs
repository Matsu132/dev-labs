import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkSnapshot} from '../src/check-snapshot.mjs';

const maxBytes=256*1024;
function readFixture(path){
 try{
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
   const info=fstatSync(fd);
   if(!info.isFile()||info.size>maxBytes)return;
   const buffer=Buffer.alloc(maxBytes+1);
   let offset=0;
   while(offset<buffer.length){
    const count=readSync(fd,buffer,offset,buffer.length-offset,null);
    if(count===0)break;
    offset+=count;
   }
   if(offset>maxBytes)return;
   return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,offset)));
  }finally{closeSync(fd);}
 }catch{return;}
}

const args=process.argv.slice(2);
const result=args.length===1&&args[0]?checkSnapshot(readFixture(args[0])):
 {exit:2,findings:[{code:'INVALID_ARGUMENTS'}]};
console.log(JSON.stringify({findings:result.findings},null,2));
process.exitCode=result.exit;
