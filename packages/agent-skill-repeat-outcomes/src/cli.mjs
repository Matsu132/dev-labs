import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {summarize,readBenchmark} from './check.mjs';

async function load(path){
  const cap=512*1024;
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await file.stat()).isFile())throw Error('Expected regular saved input');
    const data=Buffer.alloc(cap+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await file.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>cap)throw Error('Input too large');
    return readBenchmark(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size))));
  }finally{await file.close();}
}
let report;
try{
  if(process.argv.length!==3||!process.argv[2])throw Error('Expected one fixture');
  report=summarize(await load(process.argv[2]));
  process.exitCode=report.findings.length?1:0;
}catch{
  report={groups:[],findings:[{code:'INVALID_FIXTURE'}]};
  process.exitCode=2;
}
console.log(JSON.stringify(report,null,2));
