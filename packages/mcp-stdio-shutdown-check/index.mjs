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
const allowed=new Set(['input_eof','child_exit']);
const keys=(o,allowedKeys)=>Object.keys(o).every(k=>allowedKeys.includes(k));
function check(f){
 if(!object(f)||!keys(f,['version','transport','cases'])||f.version!=='2025-11-25'||f.transport!=='stdio'||
   !Array.isArray(f.cases)||!f.cases.length||f.cases.length>512) throw Error();
 let invalid=false;
 const observations=f.cases.map((row,index)=>{
  if(!object(row)||!keys(row,['order','events'])||!['known','unknown'].includes(row.order)||
     !Array.isArray(row.events)||row.events.length>8) throw Error();
  const add=(code,level='note')=>{if(level==='error') invalid=true;return {code,index,level};};
  if(row.events.some(value=>!allowed.has(value))) return add('INVALID_SHUTDOWN_MARKER','error');
  const markers=new Set(row.events);
  if(markers.size!==row.events.length) return add('REPEATED_SHUTDOWN_MARKER','error');
  if(!markers.size) return add('NO_SHUTDOWN_EVIDENCE');
  if(row.order==='unknown') return add('SHUTDOWN_ORDER_UNKNOWN');
  if(markers.size===1) return add(markers.has('input_eof')?'INPUT_EOF_ONLY':'CHILD_EXIT_ONLY');
  return add(row.events[0]==='input_eof'?'INPUT_EOF_BEFORE_CHILD_EXIT':'CHILD_EXIT_BEFORE_INPUT_EOF');
 });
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
