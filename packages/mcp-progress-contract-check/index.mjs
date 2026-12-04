import {constants,openSync,fstatSync,readSync,closeSync} from 'node:fs';
const maxBytes=256*1024;
const maxRows=2048;
const id=v=>(typeof v==='string'&&v.length<=256)||Number.isSafeInteger(v);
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
function check(rows){
 if(!Array.isArray(rows)||rows.length<1||rows.length>maxRows) throw Error();
 const requests=new Map(),active=new Map(),closed=new Set(),findings=[];
 for(const [index,row] of rows.entries()){
  if(!row||typeof row!=='object'||Array.isArray(row)) throw Error();
  const add=code=>findings.push({code,index});
  if(row.type==='request'){
   if(!id(row.id)||(row.token!==undefined&&!id(row.token))) throw Error();
   if(requests.has(row.id)){add('DUPLICATE_ACTIVE_REQUEST');continue;}
   if(row.token!==undefined&&active.has(row.token)){
    add('DUPLICATE_ACTIVE_TOKEN');
    requests.set(row.id,undefined);
    continue;
   }
   requests.set(row.id,row.token);
   if(row.token!==undefined){
    active.set(row.token,undefined);
    closed.delete(row.token);
   }
  }else if(row.type==='complete'){
   if(!id(row.id)) throw Error();
   if(!requests.has(row.id)){add('COMPLETION_WITHOUT_REQUEST');continue;}
   const token=requests.get(row.id);
   requests.delete(row.id);
   if(token!==undefined){active.delete(token);closed.add(token);}
  }else if(row.type==='progress'){
   if(!id(row.token)||!Number.isFinite(row.progress)) throw Error();
   if(!active.has(row.token)){
    add(closed.has(row.token)?'PROGRESS_AFTER_COMPLETION':'UNKNOWN_PROGRESS_TOKEN');
    continue;
   }
   const last=active.get(row.token);
   if(last!==undefined&&row.progress<=last) add('PROGRESS_NOT_INCREASING');
   active.set(row.token,row.progress);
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
