import {constants,openSync,fstatSync,readSync,closeSync} from 'node:fs';
const maxBytes=256*1024;
function load(path){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK|constants.O_NOFOLLOW);
 try{
  if(!fstatSync(fd).isFile()) throw Error();
  const data=Buffer.alloc(maxBytes+1);
  let size=0;
  while(size<data.length){
   const read=readSync(fd,data,size,data.length-size,null);
   if(!read) break;
   size+=read;
  }
  if(size>maxBytes) throw Error();
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size)));
 }finally{closeSync(fd);}
}
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const text=v=>typeof v==='string';
const label=v=>text(v)&&v.length>0;
const extensionKey=/^[A-Za-z](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\/[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/;
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||!object(f.client)||!object(f.server)) throw Error();
 const observations=[];
 let invalid=false;
 function collect(capabilities,side){
  const source=Object.hasOwn(capabilities,'extensions')?capabilities.extensions:{};
  if(!object(source)||Object.keys(source).length>256) throw Error();
  const map=new Map();
  for(const [index,[key,settings]] of Object.entries(source).entries()){
   const add=code=>{observations.push({code,side,index});invalid=true;};
   const hasGoodKey=key.length<=192&&extensionKey.exec(key)?.[0]===key;
   if(!hasGoodKey) add(!key.includes('/')?'EXTENSION_PREFIX_REQUIRED':'INVALID_EXTENSION_IDENTIFIER');
   if(!object(settings)) add('INVALID_EXTENSION_SETTINGS');
   map.set(key,{index,valid:hasGoodKey&&object(settings)});
  }
  return map;
 }
 const a=collect(f.client,'client'),b=collect(f.server,'server');
 for(const [key,left] of a){
  if(!left.valid) continue;
  const right=b.get(key);
  if(right?.valid) observations.push({code:'EXTENSION_DECLARED_BY_BOTH',clientIndex:left.index,serverIndex:right.index});
  else if(!right) observations.push({code:'EXTENSION_CLIENT_ONLY',clientIndex:left.index});
 }
 for(const [key,right] of b){
  if(right.valid&&!a.has(key)) observations.push({code:'EXTENSION_SERVER_ONLY',serverIndex:right.index});
 }
 return {observations,invalid};
}
try{
 if(process.argv.length!==3) throw Error();
 const {observations,invalid}=check(load(process.argv[2]));
 console.log(JSON.stringify({observations}));
 process.exitCode=invalid?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
