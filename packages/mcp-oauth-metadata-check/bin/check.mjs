import {closeSync,constants,fstatSync,openSync,readSync} from 'node:fs';
import {checkMetadata} from '../src/index.ts';

const maxBytes=256*1024;
function readMetadata(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK);
  try{
    if(!fstatSync(fd).isFile())throw new Error();
    const data=Buffer.alloc(maxBytes+1);
    let length=0;
    while(length<data.length){
      const read=readSync(fd,data,length,data.length-length,null);
      if(read===0)break;
      length+=read;
    }
    if(length>maxBytes)throw new Error();
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,length)));
  }finally{
    closeSync(fd);
  }
}

try{
  const args=process.argv.slice(2);
  const requireJwks=args[0]==='--require-jwks';
  if(requireJwks)args.shift();
  const [kind,expected,path]=args;
  if(args.length!==3||!path)throw new Error();
  const findings=checkMetadata(readMetadata(path),{kind,expected,requireJwks});
  console.log(JSON.stringify({findings}));
  process.exitCode=findings.some(f=>f.code==='INVALID_EXPECTATION'||f.code==='INVALID_DOCUMENT')?2:
    findings.some(f=>f.severity==='error')?1:0;
}catch{
  console.log(JSON.stringify({findings:[{severity:'error',code:'INVALID_INPUT'}]}));
  process.exitCode=2;
}
