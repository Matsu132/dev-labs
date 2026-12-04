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
const validId=v=>typeof v==='string'||Number.isSafeInteger(v);
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||!Array.isArray(f.rows)||!f.rows.length||f.rows.length>2048) throw Error();
 const pending=new Set(),findings=[];
 for(const [index,row] of f.rows.entries()){
  const add=code=>findings.push({code,index});
  if(!object(row)||!['client_to_server','server_to_client'].includes(row.direction)||
     !object(row.message)||row.message.jsonrpc!=='2.0'){
   add('INVALID_ROW');continue;
  }
  const m=row.message,hasId=Object.hasOwn(m,'id'),hasResult=Object.hasOwn(m,'result'),hasError=Object.hasOwn(m,'error');
  if(Object.hasOwn(m,'method')){
   if(!label(m.method)||hasResult||hasError){add('INVALID_MESSAGE_KIND');continue;}
   if(!hasId) continue;
   if(!validId(m.id)){add('INVALID_REQUEST_ID');continue;}
   if(row.direction!=='client_to_server'){add('UNEXPECTED_REQUEST_DIRECTION');continue;}
   if(pending.has(m.id)) add('DUPLICATE_ACTIVE_REQUEST');
   else pending.add(m.id);
   continue;
  }
  if(hasResult===hasError||(hasResult&&!object(m.result))||
     (hasError&&(!object(m.error)||!Number.isSafeInteger(m.error.code)||!text(m.error.message)))){
   add('INVALID_RESPONSE');continue;
  }
  if(row.direction!=='server_to_client'){add('UNEXPECTED_RESPONSE_DIRECTION');continue;}
  // Parse / invalid-request errors may be uncorrelatable if the request ID could not be read.
  if(!hasId&&hasError&&[-32700,-32600].includes(m.error.code)) continue;
  if(!hasId||!validId(m.id)){add('INVALID_RESPONSE_ID');continue;}
  if(!pending.delete(m.id)) add('RESPONSE_WITHOUT_REQUEST');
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
