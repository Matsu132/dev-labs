import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkHooks} from '../src/index.ts';

const maxBytes=256*1024;
function readSettings(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    if(!fstatSync(fd).isFile())throw new Error();
    const bytes=Buffer.alloc(maxBytes+1);
    let count=0;
    while(count<bytes.length){
      const read=readSync(fd,bytes,count,bytes.length-count,null);
      if(read===0)break;
      count+=read;
    }
    if(count>maxBytes)throw new Error();
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,count)));
  }finally{closeSync(fd);}
}
try{
  const args=process.argv.slice(2);
  const hooksOnly=args[0]==='--hooks-only';
  if(hooksOnly)args.shift();
  if(args[0]==='--')args.shift();
  if(args.length!==1||!args[0])throw new Error();
  const findings=checkHooks(readSettings(args[0]),hooksOnly);
  console.log(JSON.stringify({findings}));
  process.exitCode=findings.some(f=>['INVALID_DOCUMENT','INVALID_HOOKS','INPUT_LIMIT'].includes(f.code))?2:findings.length?1:0;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_INPUT'}]}));
  process.exitCode=2;
}
