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
const validId=v=>text(v)||Number.isSafeInteger(v);
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||f.transport!=='stdio'||typeof f.ordered!=='boolean'||
    typeof f.fromSessionStart!=='boolean'||!Array.isArray(f.rows)||!f.rows.length||f.rows.length>2048) throw Error();
 const states=new Map(),ambiguous=new Set(),observations=[];
 let invalid=false;
 for(const [index,row] of f.rows.entries()){
  if(!object(row)||!['client_to_server','server_to_client'].includes(row.direction)||
    !['request','response','cancel'].includes(row.type)||!validId(row.requestId)) throw Error();
  const add=(code,level='note')=>{observations.push({code,index,level});if(level==='error') invalid=true;};
  const id=row.requestId;
  if(row.type==='cancel'){
   if(row.direction!=='client_to_server'){add('SERVER_CANCEL_OUT_OF_SCOPE');continue;}
   if(!f.ordered){add('CANCEL_ORDER_UNKNOWN');continue;}
   const count=states.get(id);
   if(count===undefined) add(f.fromSessionStart?'CANCEL_REQUEST_UNKNOWN':'CANCEL_ORDER_UNKNOWN',f.fromSessionStart?'error':'note');
   else if(count===0) add('CANCEL_AFTER_COMPLETION','error');
   else if(count===1&&!ambiguous.has(id)) add('CANCEL_MATCHED_ACTIVE');
   else add('CANCEL_ORDER_UNKNOWN');
   // Even a matching notification is not evidence of actual cancellation.
  }else if((row.type==='request'&&row.direction!=='client_to_server')||(row.type==='response'&&row.direction!=='server_to_client')){
   add('UNEXPECTED_DIRECTION','error');
  }else if(f.ordered){
   const count=states.get(id)??0;
   if(row.type==='request'){
    if(count>0){
     add('DUPLICATE_ACTIVE_REQUEST','error');
     ambiguous.add(id);
    }
    states.set(id,count+1);
   }else if(count>0){
    states.set(id,count-1);
    if(count===1) ambiguous.delete(id);
   }
  }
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
