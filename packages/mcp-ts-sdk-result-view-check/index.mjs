import {isDeepStrictEqual} from 'node:util';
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
const methods=new Set(['tools/call','prompts/get','resources/read']);
function inspect(input){
 const stack=[[input,0]];
 let visited=0;
 while(stack.length){
  const [value,depth]=stack.pop();
  if(++visited>10000||depth>32||typeof value==='number'&&!Number.isFinite(value)) throw Error();
  if(value!==null&&typeof value==='object'){
   for(const child of Object.values(value)) stack.push([child,depth+1]);
   if(stack.length+visited>10000) throw Error();
  }
 }
}
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||!Array.isArray(f.pairs)||!f.pairs.length||f.pairs.length>256) throw Error();
 inspect(f);
 const findings=[];
 for(const [index,pair] of f.pairs.entries()){
  if(!object(pair)||!methods.has(pair.method)) throw Error();
  const add=code=>findings.push({code,index});
  if(!object(pair.raw)||!object(pair.client)||pair.raw.view!=='raw'||pair.client.view!=='client'){
   add('EXPLICIT_VIEWS_REQUIRED');continue;
  }
  const {result:wire}=pair.raw;
  const {result:client}=pair.client;
  if(!object(wire)||wire.resultType!=='complete'||!object(client)){
   add('INVALID_COMPLETE_RESULT_PAIR');continue;
  }
  // Drop exactly one wire discriminator, never recurse into data or strip metadata.
  const {resultType:_discriminator,...expected}=wire;
  if(Object.hasOwn(client,'resultType')) add('CLIENT_DISCRIMINATOR_PRESENT');
  let missing=false,changed=false,extra=false;
  for(const key of Object.keys(expected)){
   if(!Object.hasOwn(client,key)) missing=true;
   else if(!isDeepStrictEqual(expected[key],client[key])) changed=true;
  }
  for(const key of Object.keys(client)) if(key!=='resultType'&&!Object.hasOwn(expected,key)) extra=true;
  if(missing) add('CLIENT_FIELD_MISSING');
  if(changed) add('CLIENT_FIELD_CHANGED');
  if(extra) add('CLIENT_FIELD_ADDED');
 }
 return findings;
}
try{
 if(process.argv.length!==3) throw Error();
 const findings=check(load(process.argv[2]));
 console.log(JSON.stringify({findings}));
 process.exitCode=findings.length?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
