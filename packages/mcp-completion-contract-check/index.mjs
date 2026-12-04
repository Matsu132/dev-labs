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
const groups={prompts:'name',resources:'uri',resourceTemplates:'uriTemplate'};
function check(fixture){
 if(!object(fixture)||!object(fixture.catalog)) throw Error();
 const groupEntries=new Map();
 for(const [key,field] of Object.entries(groups)){
  const rows=fixture.catalog[key]??[];
  if(!Array.isArray(rows)||rows.length>512||rows.some(row=>!object(row)||!label(row[field]))) throw Error();
  groupEntries.set(key,new Set(rows.map(row=>row[field])));
 }
 const exchanges=fixture.exchanges;
 if(!Array.isArray(exchanges)||exchanges.length<1||exchanges.length>256) throw Error();
 const findings=[];
 for(const [index,x] of exchanges.entries()){
  if(!object(x)) throw Error();
  const add=code=>findings.push({code,index});
  if(!object(fixture.capabilities?.completions)) add('COMPLETIONS_NOT_DECLARED');
  const request=x.request;
  if(!object(request)||request.method!=='completion/complete'||!object(request.params)){
   add('INVALID_REQUEST');
  }else{
   const {ref,argument,context}=request.params;
   if(!object(ref)||!['ref/prompt','ref/resource'].includes(ref.type)||
     !label(ref.type==='ref/prompt'?ref.name:ref.uri)){
    add('INVALID_REFERENCE');
   }else if(ref.type==='ref/prompt'?!groupEntries.get('prompts').has(ref.name):
     !groupEntries.get('resourceTemplates').has(ref.uri)&&!groupEntries.get('resources').has(ref.uri)){
    add('UNKNOWN_REFERENCE');
   }
   if(!object(argument)||!label(argument.name)||!text(argument.value)||
      (context!==undefined&&(!object(context)||(context.arguments!==undefined&&
      (!object(context.arguments)||Object.values(context.arguments).some(v=>!text(v))))))) add('INVALID_ARGUMENT');
  }
  const response=x.response;
  if(!object(response)||Object.hasOwn(response,'result')===Object.hasOwn(response,'error')){
   add('INVALID_RESPONSE');
   continue;
  }
  if(Object.hasOwn(response,'error')){
   if(!object(response.error)||!Number.isSafeInteger(response.error.code)||!text(response.error.message)) add('INVALID_RESPONSE');
   continue;
  }
  const complete=response.result;
  if(!object(complete)||complete.resultType!=='complete'||!object(complete.completion)){
   add('INVALID_RESPONSE');
   continue;
  }
  const {values,total,hasMore}=complete.completion;
  if(!Array.isArray(values)||values.length>100||values.some(v=>!text(v))) add('INVALID_COMPLETION_VALUES');
  if(total!==undefined&&(!Number.isSafeInteger(total)||total<0||(Array.isArray(values)&&total<values.length))) add('INVALID_COMPLETION_TOTAL');
  if(hasMore!==undefined&&typeof hasMore!=='boolean') add('INVALID_COMPLETION_HAS_MORE');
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
