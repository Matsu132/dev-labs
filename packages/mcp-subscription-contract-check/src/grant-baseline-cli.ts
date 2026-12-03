import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {compareHonoredGrants} from './grant-baseline.js';

const maxBytes=128*1024;

function readFixture(path:string):unknown {
 try{
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
   const file=fstatSync(fd);
   if(!file.isFile()||file.size>maxBytes)return undefined;
   const bytes=Buffer.alloc(maxBytes+1);
   let offset=0;
   while(offset<bytes.length){
    const count=readSync(fd,bytes,offset,bytes.length-offset,null);
    if(count===0)break;
    offset+=count;
   }
   if(offset>maxBytes)return undefined;
   const json=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset));
   return JSON.parse(json) as unknown;
  }finally{
   closeSync(fd);
  }
 }catch{
  return undefined;
 }
}

const args=process.argv.slice(2);
const result=args.length===2?compareHonoredGrants(readFixture(args[0]),readFixture(args[1])):
 {exit:2,findings:[{code:'INVALID_ARGUMENTS'}]};
console.log(JSON.stringify({findings:result.findings},null,2));
process.exitCode=result.exit;
