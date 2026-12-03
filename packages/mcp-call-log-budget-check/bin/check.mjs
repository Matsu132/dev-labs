import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkCallLog} from '../src/index.mjs';

function readLocal(path,maxBytes){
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
    return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.subarray(0,offset));
  }finally{
    closeSync(fd);
  }
}

function fail(code){
  console.log(JSON.stringify({summaries:[],findings:[{code}]}));
  process.exitCode=2;
}

function main(args){
  const [logPath,policyPath,extra]=args;
  if(!logPath||!policyPath||extra!==undefined)return fail('INVALID_INPUT');
  let policy,log;
  try{policy=JSON.parse(readLocal(policyPath,64*1024));}catch{return fail('INVALID_POLICY');}
  try{log=readLocal(logPath,4*1024*1024);}catch{return fail('INVALID_LOG');}
  const {exit,report}=checkCallLog(log,policy);
  console.log(JSON.stringify(report));
  process.exitCode=exit;
}

main(process.argv.slice(2));
