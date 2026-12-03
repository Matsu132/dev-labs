import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {scanFixture} from '../src/scan-fixture.mjs';

const maxBytes=256*1024;
const fixtureKinds=new Map([['--catalog','catalog'],['--trace','trace'],['--auth','auth']]);
const invalidCodes={catalog:'INVALID_CATALOG_FIXTURE',trace:'INVALID_TRACE_FIXTURE',auth:'INVALID_AUTH_FIXTURE'};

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
   const input=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset));
   return JSON.parse(input);
  }finally{closeSync(fd);}
 }catch{return;}
}

const args=process.argv.slice(2);
const findings=[];
if(args.length===0||args.length>24||args.length%2!==0||
   args.some((arg,i)=>i%2===0?!fixtureKinds.has(arg):!arg||arg.startsWith('--'))){
 findings.push({fixture:null,code:'INVALID_ARGUMENTS'});
}else{
 for(let i=0;i<args.length;i+=2){
  const kind=fixtureKinds.get(args[i]),fixture=i/2;
  const codes=scanFixture(kind,readLocal(args[i+1]));
  for(const code of codes??[invalidCodes[kind]])findings.push({fixture,code});
 }
}
console.log(JSON.stringify({findings},null,2));
process.exitCode=findings.some(({code})=>code.startsWith('INVALID_'))?2:findings.length?1:0;
