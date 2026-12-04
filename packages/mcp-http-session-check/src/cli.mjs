import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {validate} from './check.mjs';
import {summarizeSse} from './sse-summary.mjs';

async function load(path){
  const max=512*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Not regular');
    const buffer=Buffer.alloc(max+1);
    let size=0;
    while(size<buffer.length){
      const {bytesRead}=await file.read(buffer,size,buffer.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)throw Error('Oversized fixture');
    return new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,size));
  }finally{await file.close();}
}
let report;
try{
  const args=process.argv.slice(2);
  const sse=args.length===2&&args[0]==='--sse-summary';
  const fixture=sse?args[1]:args[0];
  if((!sse&&args.length!==1)||!fixture)throw Error('Invalid arguments');
  const source=await load(fixture);
  if(sse){
    report={mode:'sse-summary', ...summarizeSse(source)};
    process.exitCode=0;
  }else{
    report=validate(JSON.parse(source));
    process.exitCode=report.findings.length?1:0;
  }
}catch{
  report={mode:null,findings:[{code:'INVALID_FIXTURE',record:null}]};
  process.exitCode=2;
}
console.log(JSON.stringify(report,null,2));
