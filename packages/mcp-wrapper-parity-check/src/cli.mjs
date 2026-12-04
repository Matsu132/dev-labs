import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {checkParity,readCatalog,readWrappers} from './check.mjs';

async function load(path){
  const maxBytes=512*1024;
  const handle=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await handle.stat()).isFile())throw Error('Expected regular input');
    const data=Buffer.alloc(maxBytes+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await handle.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>maxBytes)throw Error('Input too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size)));
  }finally{await handle.close();}
}

let code='INVALID_ARGUMENTS';
let findings;
try{
  const [catalogPath,wrapperPath,...extra]=process.argv.slice(2);
  if(!catalogPath||!wrapperPath||extra.length)throw Error('Invalid arguments');
  code='INVALID_CATALOG';
  const catalog=readCatalog(await load(catalogPath));
  code='INVALID_WRAPPER_LIST';
  const wrappers=readWrappers(await load(wrapperPath));
  findings=checkParity(catalog,wrappers);
  process.exitCode=findings.length?1:0;
}catch{
  findings=[{code}];
  process.exitCode=2;
}
console.log(JSON.stringify({findings},null,2));
