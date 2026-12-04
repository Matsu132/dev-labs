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
const order=['debug','info','notice','warning','error','critical','alert','emergency'];
const older=new Set(['2024-11-05','2025-03-26','2025-06-18','2025-11-25']);
const knownKeys=(v,keys)=>Object.keys(v).every(k=>keys.includes(k));
const ordinal=v=>Number.isSafeInteger(v)&&v>=0&&v<2048;
function check(f){
 if(!object(f)||!knownKeys(f,['version','rows'])||!Array.isArray(f.rows)||!f.rows.length||f.rows.length>2048) throw Error();
 if(older.has(f.version)) return {status:'legacy_skipped',findings:[]};
 if(f.version!=='2026-07-28') throw Error();
 const requests=new Map(),findings=[];
 for(const [index,row] of f.rows.entries()){
  if(!object(row)) throw Error();
  const add=code=>findings.push({code,index});
  if(row.type==='request'){
   if(!knownKeys(row,['type','logLevel'])) throw Error();
   const invalid=Object.hasOwn(row,'logLevel')&&!order.includes(row.logLevel);
   if(invalid) add('INVALID_REQUEST_LOG_LEVEL');
   requests.set(index,{level:row.logLevel,closed:false,invalid});
  }else if(row.type==='complete'){
   if(!knownKeys(row,['type','requestIndex'])||!ordinal(row.requestIndex)) throw Error();
   const request=requests.get(row.requestIndex);
   if(!request||request.closed) add('INVALID_COMPLETION_ASSOCIATION');
   else request.closed=true;
  }else if(row.type==='notification'){
   if(!knownKeys(row,['type','requestIndex','stream','streamRequestIndex','level'])||!ordinal(row.requestIndex)||
      !['response','subscription','other'].includes(row.stream)||
      (row.stream==='response'?!ordinal(row.streamRequestIndex):Object.hasOwn(row,'streamRequestIndex'))) throw Error();
   const request=requests.get(row.requestIndex);
   if(!request) add('UNKNOWN_REQUEST_ASSOCIATION');
   if(!order.includes(row.level)) add('INVALID_NOTIFICATION_LOG_LEVEL');
   if(row.stream!=='response'||row.streamRequestIndex!==row.requestIndex) add('WRONG_RESPONSE_STREAM');
   if(!request) continue;
   if(request.closed) add('NOTIFICATION_AFTER_RESPONSE');
   if(request.invalid) continue;
   if(request.level===undefined) add('LOGGING_NOT_REQUESTED');
   else if(order.includes(row.level)&&order.indexOf(row.level)<order.indexOf(request.level)) add('NOTIFICATION_BELOW_THRESHOLD');
  }else throw Error();
 }
 return {status:'checked',findings};
}
try{
 if(process.argv.length!==3) throw Error();
 const report=check(load(process.argv[2]));
 console.log(JSON.stringify(report));
 process.exitCode=report.findings.length?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
