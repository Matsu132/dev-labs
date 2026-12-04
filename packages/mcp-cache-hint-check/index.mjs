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
const methodNames=new Set(['tools/list','prompts/list','resources/list','resources/templates/list','resources/read']);
const legacy=new Set(['2024-11-05','2025-03-26','2025-06-18','2025-11-25']);
function check(f){
 if(!object(f)||!Array.isArray(f.responses)||!f.responses.length||f.responses.length>512) throw Error();
 const findings=[];
 let invalid=false;
 for(const [index,row] of f.responses.entries()){
  if(!object(row)||!label(row.version)||!label(row.method)) throw Error();
  const add=(code,level='error')=>{findings.push({code,index,level});if(level==='error')invalid=true;};
  if(!methodNames.has(row.method)||legacy.has(row.version)) continue;
  if(row.version!=='2026-07-28'){add('UNSUPPORTED_VERSION','note');continue;}
  const response=row.response;
  if(!object(response)||Object.hasOwn(response,'result')===Object.hasOwn(response,'error')){
   add('INVALID_RESPONSE');
   continue;
  }
  if(Object.hasOwn(response,'error')){
   if(!object(response.error)||!Number.isSafeInteger(response.error.code)||!text(response.error.message)) add('INVALID_RESPONSE');
   continue;
  }
  const result=response.result;
  if(!object(result)){add('INVALID_RESPONSE');continue;}
  if(result.resultType==='input_required') continue;
  if(result.resultType!=='complete'){add('INVALID_RESPONSE');continue;}
  if(!Object.hasOwn(result,'ttlMs')) add('MISSING_TTL','note');
  else if(typeof result.ttlMs!=='number'||!Number.isFinite(result.ttlMs)||result.ttlMs<0) add('INVALID_TTL');
  if(!Object.hasOwn(result,'cacheScope')) add('MISSING_CACHE_SCOPE','note');
  else if(!['public','private'].includes(result.cacheScope)) add('INVALID_CACHE_SCOPE');
 }
 return {findings,invalid};
}
try{
 if(process.argv.length!==3) throw Error();
 const {findings,invalid}=check(load(process.argv[2]));
 console.log(JSON.stringify({findings}));
 process.exitCode=invalid?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
