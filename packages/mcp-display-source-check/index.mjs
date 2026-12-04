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
const kinds=new Set(['tool','prompt','resource']);
const sources=new Set(['title','annotations.title','name']);
const owns=(o,k)=>Object.hasOwn(o,k);
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||!Array.isArray(f.cases)||!f.cases.length||f.cases.length>512) throw Error();
 const observations=[];
 let invalid=false;
 for(const [index,row] of f.cases.entries()){
  if(!object(row)||!kinds.has(row.kind)||!sources.has(row.expectedSource)) throw Error();
  const d=row.declaration;
  const add=(code,source)=>{
   observations.push(source===undefined?{code,index}:{code,index,source});
   if(code!=='DISPLAY_SOURCE_MATCH') invalid=true;
  };
  if(!object(d)||!label(d.name)||(owns(d,'title')&&!text(d.title))){
   add('INVALID_DISPLAY_DECLARATION');continue;
  }
  const toolAnnotations=row.kind==='tool'&&owns(d,'annotations');
  if(toolAnnotations&&(!object(d.annotations)||(owns(d.annotations,'title')&&!text(d.annotations.title)))){
   add('INVALID_TOOL_ANNOTATION_DISPLAY_TITLE');continue;
  }
  const source=owns(d,'title')?'title':toolAnnotations&&owns(d.annotations,'title')?'annotations.title':'name';
  add(source===row.expectedSource?'DISPLAY_SOURCE_MATCH':'DISPLAY_SOURCE_MISMATCH',source);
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
