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
const standardInstant=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|([+-])(\d{2}):(\d{2}))$/i;
function timestampProfile(value){
 const m=standardInstant.exec(value);
 if(!m||m[0].length!==value.length) return false;
 const [year,month,day,hour,minute,second]=m.slice(1,7).map(Number);
 const leap=year%4===0&&(year%100!==0||year%400===0);
 const monthLengths=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 return month>=1&&month<=12&&day>=1&&day<=monthLengths[month-1]&&
   hour<=23&&minute<=59&&second<=59&&(!m[7]||(Number(m[8])<=23&&Number(m[9])<=59));
}
function check(f){
 if(!object(f)||f.version!=='2026-07-28'||!Array.isArray(f.items)||!f.items.length||f.items.length>512) throw Error();
 const findings=[];
 let invalid=false;
 for(const [index,item] of f.items.entries()){
  if(!object(item)||!['resource','content'].includes(item.kind)) throw Error();
  const add=(code,level='error')=>{findings.push({code,index,level});if(level==='error')invalid=true;};
  if(!Object.hasOwn(item,'annotations')) continue;
  const a=item.annotations;
  if(!object(a)){add('INVALID_ANNOTATIONS');continue;}
  if(Object.hasOwn(a,'audience')&&(!Array.isArray(a.audience)||a.audience.some(v=>!['user','assistant'].includes(v)))) add('INVALID_AUDIENCE');
  if(Object.hasOwn(a,'priority')){
   if(typeof a.priority!=='number'||!Number.isFinite(a.priority)) add('INVALID_PRIORITY');
   else if(a.priority<0||a.priority>1) add('PRIORITY_OUTSIDE_PROFILE','note');
  }
  if(Object.hasOwn(a,'lastModified')){
   if(!text(a.lastModified)) add('INVALID_LAST_MODIFIED');
   else if(!timestampProfile(a.lastModified)) add('LAST_MODIFIED_OUTSIDE_PROFILE','note');
  }
 }
 return {findings,invalid};
}
try{
 if(process.argv.length!==3) throw Error();
 const {findings,invalid}=check(load(process.argv[2]));
 console.log(JSON.stringify({findings}));
 process.exitCode=invalid?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
