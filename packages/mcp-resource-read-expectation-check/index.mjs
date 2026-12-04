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
const notFound=new Map([['2025-11-25',-32002],['2026-07-28',-32602]]);
const knownKeys=(v,keys)=>Object.keys(v).every(k=>keys.includes(k));
function check(f){
 if(!object(f)||!knownKeys(f,['cases'])||!Array.isArray(f.cases)||!f.cases.length||f.cases.length>512) throw Error();
 const findings=[];
 for(const [index,row] of f.cases.entries()){
  if(!object(row)||!knownKeys(row,['version','expected','outcome'])||!notFound.has(row.version)||
    !['present','absent'].includes(row.expected)||!object(row.outcome)) throw Error();
  const {verdict,contentsCount,code}=row.outcome;
  const add=code=>findings.push({code,index});
  if(verdict==='success'){
   if(!knownKeys(row.outcome,['verdict','contentsCount'])||!Number.isSafeInteger(contentsCount)||contentsCount<0) throw Error();
   if(row.expected==='absent') add(contentsCount===0?'ABSENT_RETURNED_EMPTY_SUCCESS':'ABSENT_RETURNED_SUCCESS');
  }else if(verdict==='error'){
   if(!knownKeys(row.outcome,['verdict','code'])||!Number.isSafeInteger(code)) throw Error();
   if(row.expected==='present') add('PRESENT_RETURNED_ERROR');
   else if(code!==notFound.get(row.version)) add(code===-32002||code===-32602?'OTHER_REVISION_NOT_FOUND_CODE':'UNEXPECTED_ABSENT_ERROR');
  }else throw Error();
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
