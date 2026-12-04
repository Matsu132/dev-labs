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
const prefixLabel=/^[A-Za-z](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
const localName=/^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/;
const unprefixedReserved=new Set(['progressToken','traceparent','tracestate','baggage']);
const matches=(re,value)=>re.exec(value)?.[0]===value;
function classify(key){
 if(!text(key)||key.length>256) return 'INVALID_KEY_INPUT';
 const parts=key.split('/');
 if(parts.length>2) return 'INVALID_KEY_SEPARATOR';
 let name=key,labels;
 if(parts.length===2){
  labels=parts[0].split('.');
  name=parts[1];
  if(!labels.every(label=>matches(prefixLabel,label))) return 'INVALID_KEY_PREFIX';
 }
 if(name!==''&&!matches(localName,name)) return 'INVALID_KEY_NAME';
 if(!labels&&unprefixedReserved.has(name)) return 'RESERVED_PROTOCOL_KEY';
 if(labels&&['mcp','modelcontextprotocol'].includes(labels[1]?.toLowerCase())) return 'RESERVED_PROTOCOL_PREFIX';
 return 'GENERIC_METADATA_KEY';
}
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||Object.keys(f).some(k=>!['version','keys'].includes(k))||
    !Array.isArray(f.keys)||f.keys.length>1024) throw Error();
 return f.keys.map((key,index)=>({code:classify(key),index}));
}
try{
 if(process.argv.length!==3) throw Error();
 const observations=check(load(process.argv[2]));
 console.log(JSON.stringify({observations}));
 process.exitCode=observations.some(r=>r.code.startsWith('INVALID_'))?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
