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
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||!Array.isArray(f.responses)||!f.responses.length||f.responses.length>512) throw Error();
 const findings=[];
 const outcomes={complete:0,protocolError:0,inputRequired:0};
 for(const [index,response] of f.responses.entries()){
  const add=(code,contentIndex)=>findings.push(contentIndex===undefined?{code,index}:{code,index,contentIndex});
  if(!object(response)||Object.hasOwn(response,'result')===Object.hasOwn(response,'error')){
   add('INVALID_RESPONSE');continue;
  }
  if(Object.hasOwn(response,'error')){
   if(!object(response.error)||!Number.isSafeInteger(response.error.code)||!text(response.error.message)) add('INVALID_RESPONSE');
   else outcomes.protocolError++;
   continue;
  }
  const r=response.result;
  if(!object(r)){add('INVALID_RESPONSE');continue;}
  if(r.resultType==='input_required'){outcomes.inputRequired++;continue;}
  if(r.resultType!=='complete'||!Array.isArray(r.contents)||r.contents.length>512){
   add('INVALID_COMPLETE_CONTENTS');continue;
  }
  outcomes.complete++;
  for(const [contentIndex,c] of r.contents.entries()){
   if(!object(c)){add('INVALID_CONTENT_ENTRY',contentIndex);continue;}
   if(!label(c.uri)) add('INVALID_CONTENT_URI',contentIndex);
   if(Object.hasOwn(c,'mimeType')&&!text(c.mimeType)) add('INVALID_CONTENT_MIME',contentIndex);
   const hasText=Object.hasOwn(c,'text'),hasBlob=Object.hasOwn(c,'blob');
   if(hasText===hasBlob||!(hasText?text(c.text):text(c.blob))) add('INVALID_CONTENT_BODY_SHAPE',contentIndex);
  }
 }
 return {findings,outcomes};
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
