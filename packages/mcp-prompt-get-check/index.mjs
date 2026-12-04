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
 if(!object(f)||!object(f.catalog)||!Array.isArray(f.catalog.prompts)||f.catalog.prompts.length>512||
    !Array.isArray(f.exchanges)||!f.exchanges.length||f.exchanges.length>256) throw Error();
 const declared=new Map();
 for(const prompt of f.catalog.prompts){
  if(!object(prompt)||!label(prompt.name)||declared.has(prompt.name)) throw Error();
  const args=prompt.arguments===undefined?[]:prompt.arguments;
  if(!Array.isArray(args)||args.length>128) throw Error();
  const seen=new Set(),required=[];
  for(const arg of args){
   if(!object(arg)||!label(arg.name)||seen.has(arg.name)||(arg.required!==undefined&&typeof arg.required!=='boolean')) throw Error();
   seen.add(arg.name);
   if(arg.required===true) required.push(arg.name);
  }
  declared.set(prompt.name,required);
 }
 const findings=[];
 const outcomes={complete:0,protocolError:0,inputRequired:0};
 for(const [index,row] of f.exchanges.entries()){
  if(!object(row)) throw Error();
  const add=(code,messageIndex)=>findings.push(messageIndex===undefined?{code,index}:{code,index,messageIndex});
  const {request,response}=row;
  if(!object(request)||request.method!=='prompts/get'||!object(request.params)||!label(request.params.name)){
   add('INVALID_REQUEST');
  }else{
   const args=request.params.arguments===undefined?{}:request.params.arguments;
   const required=declared.get(request.params.name);
   if(!required) add('UNKNOWN_PROMPT');
   if(!object(args)||Object.values(args).some(v=>!text(v))) add('INVALID_ARGUMENTS');
   if(object(args)&&required?.some(key=>!Object.hasOwn(args,key))) add('MISSING_REQUIRED_ARGUMENTS');
  }
  if(!object(response)||Object.hasOwn(response,'result')===Object.hasOwn(response,'error')){
   add('INVALID_RESPONSE');
   continue;
  }
  if(Object.hasOwn(response,'error')){
   if(!object(response.error)||!Number.isSafeInteger(response.error.code)||!text(response.error.message)) add('INVALID_RESPONSE');
   else outcomes.protocolError++;
   continue;
  }
  const result=response.result;
  if(!object(result)){add('INVALID_RESPONSE');continue;}
  if(result.resultType==='input_required'){outcomes.inputRequired++;continue;}
  if(result.resultType!=='complete'||!Array.isArray(result.messages)||result.messages.length>128||
     (result.description!==undefined&&!text(result.description))){
   add('INVALID_COMPLETE_RESULT');
   continue;
  }
  outcomes.complete++;
  for(const [messageIndex,message] of result.messages.entries()){
   if(!object(message)){add('INVALID_MESSAGE',messageIndex);continue;}
   if(!['user','assistant'].includes(message.role)) add('INVALID_ROLE',messageIndex);
   if(!contentShape(message.content)) add('INVALID_CONTENT',messageIndex);
  }
 }
 return {findings,outcomes};
}
function contentShape(c){
 if(!object(c)) return false;
 switch(c.type){
  case 'text': return text(c.text);
  case 'image':
  case 'audio': return text(c.data)&&label(c.mimeType);
  case 'resource_link': return label(c.uri)&&label(c.name)&&(c.mimeType===undefined||text(c.mimeType));
  case 'resource': {
   const r=c.resource;
   return object(r)&&label(r.uri)&&(r.mimeType===undefined||text(r.mimeType))&&((text(r.text)&&!Object.hasOwn(r,'blob'))||(text(r.blob)&&!Object.hasOwn(r,'text')));
  }
  default: return false;
 }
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
