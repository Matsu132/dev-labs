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
const modern='2026-07-28';
const historical=new Set(['2024-11-05','2025-03-26','2025-06-18','2025-11-25']);
const core=new Set(['complete','input_required']);
const knownKeys=(v,keys)=>Object.keys(v).every(k=>keys.includes(k));
const tag=v=>label(v)&&v.length<=128&&v.trim()===v;
function check(f){
 if(!object(f)||!knownKeys(f,['recognizedExtensionTypes','rows'])||!Array.isArray(f.rows)||
    !f.rows.length||f.rows.length>512) throw Error();
 const extensionList=Object.hasOwn(f,'recognizedExtensionTypes')?f.recognizedExtensionTypes:[];
 if(!Array.isArray(extensionList)||extensionList.length>128) throw Error();
 const extensions=new Set();
 for(const name of extensionList){
  if(!tag(name)||core.has(name)||extensions.has(name)) throw Error();
  extensions.add(name);
 }
 const findings=[];
 let invalid=false;
 for(const [index,row] of f.rows.entries()){
  if(!object(row)||!knownKeys(row,['version','response'])||(!historical.has(row.version)&&row.version!==modern)) throw Error();
  const add=(code,level='error')=>{findings.push({code,index,level});if(level==='error') invalid=true;};
  const e=row.response;
  if(!object(e)||!knownKeys(e,['result'])||!object(e.result)||!knownKeys(e.result,['resultType'])){
   add('INVALID_SUCCESS_SHAPE');
   continue;
  }
  if(!Object.hasOwn(e.result,'resultType')){
   if(row.version===modern) add('MISSING_MODERN_RESULT_TYPE');
   else add('LEGACY_IMPLICIT_COMPLETE','note');
   continue;
  }
  const {resultType}=e.result;
  if(!tag(resultType)) add('INVALID_RESULT_TYPE');
  else if(!core.has(resultType)&&!extensions.has(resultType)) add('UNRECOGNIZED_RESULT_TYPE');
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
