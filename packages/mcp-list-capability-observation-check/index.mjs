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
const methods=[
 ['tools/list','tools'],['prompts/list','prompts'],['resources/list','resources'],
];
const methodKeys=new Set(methods.map(([method])=>method));
const keys=(o,allowed)=>Object.keys(o).every(k=>allowed.includes(k));
function check(f){
 if(!object(f)||!keys(f,['version','cases'])||f.version!=='2026-07-28'||
   !Array.isArray(f.cases)||!f.cases.length||f.cases.length>256) throw Error();
 const observations=[];
 let invalid=false;
 for(const [index,row] of f.cases.entries()){
  if(!object(row)||!keys(row,['coverageComplete','scope','capabilities','observations'])||
     typeof row.coverageComplete!=='boolean'||!Array.isArray(row.scope)||!row.scope.length||
     row.scope.length>methods.length||row.scope.some(x=>!methodKeys.has(x))||
     new Set(row.scope).size!==row.scope.length||!object(row.capabilities)||
     !object(row.observations)||!keys(row.observations,row.scope)) throw Error();
  const add=(code,methodIndex,level='note')=>{
   observations.push({code,index,methodIndex,level});
   if(level==='error') invalid=true;
  };
  for(const [methodIndex,[method,capability]] of methods.entries()){
   if(!row.scope.includes(method)) continue;
   const declared=Object.hasOwn(row.capabilities,capability);
   if(declared&&!object(row.capabilities[capability])) throw Error();
   const saved=Object.hasOwn(row.observations,method)?row.observations[method]:undefined;
   if(saved!==undefined){
    if(!object(saved)||!['listed','unsupported','other_error'].includes(saved.outcome)) throw Error();
    if(saved.outcome==='listed'){
     if(!keys(saved,['outcome','itemCount'])||!Number.isSafeInteger(saved.itemCount)||saved.itemCount<0) throw Error();
    }else if(!keys(saved,['outcome'])) throw Error();
   }
   if(!row.coverageComplete){add('OBSERVATION_SCOPE_INCOMPLETE',methodIndex);continue;}
   if(saved===undefined){add(declared?'DECLARED_LIST_UNOBSERVED':'UNDECLARED_LIST_UNOBSERVED',methodIndex);continue;}
   if(saved.outcome==='other_error'){add('LIST_SUPPORT_INCONCLUSIVE',methodIndex);continue;}
   if(saved.outcome==='listed'){
    if(!declared) add('LIST_SUCCESS_WITHOUT_DECLARATION',methodIndex,'error');
    else add(saved.itemCount===0?'DECLARED_LIST_EMPTY_SUCCESS':'DECLARED_LIST_SUCCESS',methodIndex);
   }else if(declared) add('DECLARED_LIST_UNSUPPORTED',methodIndex,'error');
   else add('UNDECLARED_LIST_UNSUPPORTED',methodIndex);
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
