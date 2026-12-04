import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {packageContract,check} from './check.mjs';

async function read(path) {
  const max=256*1024;
  const fd=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await fd.stat()).isFile())throw Error('Not a regular file');
    const data=Buffer.alloc(max+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await fd.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)throw Error('Fixture exceeds limit');
    return new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size));
  }finally{await fd.close();}
}

let findings;
try{
  const [manifest,...rest]=process.argv.slice(2);
  const options=new Map();
  const allowed=['--dockerfile','--compose','--service','--package-index'];
  if(!manifest||manifest.startsWith('-')||rest.length%2)throw Error('Invalid arguments');
  for(let i=0;i<rest.length;i+=2){
    const key=rest[i],value=rest[i+1];
    if(!allowed.includes(key)||!value||value.startsWith('-')||options.has(key))throw Error('Invalid option');
    options.set(key,value);
  }
  const docker=options.get('--dockerfile'),compose=options.get('--compose'),service=options.get('--service');
  const index=options.get('--package-index');
  if((!docker&&!compose)||(service&&!compose)||(index!==undefined&&!/^\d{1,2}$/u.test(index)))throw Error('Invalid selection');
  findings=check(packageContract(JSON.parse(await read(manifest)),index===undefined?undefined:Number(index)),
    docker?await read(docker):undefined,compose?JSON.parse(await read(compose)):undefined,service);
  process.exitCode=findings.length?1:0;
}catch{
  findings=[{file:null,line:null,code:'INVALID_FIXTURE'}];
  process.exitCode=2;
}
console.log(JSON.stringify({findings},null,2));
