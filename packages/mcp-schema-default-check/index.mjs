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
const types=new Set(['null','boolean','number','integer','string','array','object']);
const complex=['$ref','$dynamicRef','$recursiveRef','allOf','anyOf','oneOf','not','if','then','else'];
function bound(v){
 const stack=[[v,0]];
 let seen=0;
 while(stack.length){
  const [value,depth]=stack.pop();
  if(++seen>10000||depth>24||(typeof value==='number'&&!Number.isFinite(value))) throw Error();
  if(value!==null&&typeof value==='object'){
   for(const child of Object.values(value)) stack.push([child,depth+1]);
   if(stack.length+seen>10000) throw Error();
  }
 }
}
function same(a,b){
 if(a===b) return true;
 if(Array.isArray(a)||Array.isArray(b)) return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 if(!object(a)||!object(b)) return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
function matches(type,v){
 switch(type){
  case 'null':return v===null;
  case 'integer':return Number.isInteger(v);
  case 'array':return Array.isArray(v);
  case 'object':return object(v);
  default:return typeof v===type;
 }
}
function check(f){
 if(!object(f)||!Array.isArray(f.schemas)||!f.schemas.length||f.schemas.length>128) throw Error();
 bound(f);
 const observations=[];
 let invalid=false;
 for(const [schemaIndex,schema] of f.schemas.entries()){
  if(!object(schema)||!object(schema.properties)||Object.keys(schema.properties).length>256) throw Error();
  for(const [propertyIndex,value] of Object.values(schema.properties).entries()){
   if(typeof value==='boolean') continue;
   if(!object(value)) throw Error();
   if(!Object.hasOwn(value,'default')) continue;
   const add=(code,level)=>{observations.push({code,schemaIndex,propertyIndex,level});if(level==='error') invalid=true;};
   if(complex.some(k=>Object.hasOwn(value,k))||Array.isArray(value.type)){
    add('DEFAULT_CONSTRAINTS_OUTSIDE_PROFILE','note');continue;
   }
   if(Object.hasOwn(value,'type')&&!types.has(value.type)){add('INVALID_TYPE_DECLARATION','error');continue;}
   if(Object.hasOwn(value,'enum')&&(!Array.isArray(value.enum)||!value.enum.length||value.enum.length>128)){
    add('INVALID_ENUM_DECLARATION','error');continue;
   }
   if(Object.hasOwn(value,'type')&&!matches(value.type,value.default)) add('DEFAULT_TYPE_MISMATCH','note');
   if(Object.hasOwn(value,'enum')&&!value.enum.some(v=>same(v,value.default))) add('DEFAULT_ENUM_MISMATCH','note');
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
