import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {checkTranscript} from './check.mjs';

async function readFixture(path){
  const maxBytes=1024*1024;
  const handle=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    if(!(await handle.stat()).isFile())throw Error('Expected a regular file');
    const data=Buffer.alloc(maxBytes+1);
    let length=0;
    while(length<data.length){
      const {bytesRead}=await handle.read(data,length,data.length-length,null);
      if(!bytesRead)break;
      length+=bytesRead;
    }
    if(length>maxBytes)throw Error('Fixture too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,length)));
  }finally{await handle.close();}
}

let findings;
try{
  if(process.argv.length!==3||!process.argv[2])throw Error('Expected one fixture');
  findings=checkTranscript(await readFixture(process.argv[2]));
}catch{
  findings=[{code:'INVALID_FIXTURE',row:null}];
}
console.log(JSON.stringify({findings},null,2));
process.exitCode=findings.some(finding=>finding.code==='INVALID_FIXTURE')?2:findings.length?1:0;
