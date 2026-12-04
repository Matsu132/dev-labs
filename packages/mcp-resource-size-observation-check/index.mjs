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
const basisNames=new Set(['raw_bytes','encoded_bytes','characters','tokens']);
const size=v=>Number.isSafeInteger(v)&&v>=0;
const keys=(o,allowed)=>Object.keys(o).every(k=>allowed.includes(k));
function check(f){
 if(!object(f)||!keys(f,['version','rows'])||f.version!=='2026-07-28'||
   !Array.isArray(f.rows)||!f.rows.length||f.rows.length>512) throw Error();
 let invalid=false;
 const observations=f.rows.map((row,index)=>{
  if(!object(row)||!keys(row,['catalogSize','measurement'])) throw Error();
  const out=(code,level='note')=>{if(level==='error') invalid=true;return {code,index,level};};
  const hasSize=Object.hasOwn(row,'catalogSize');
  if(hasSize&&!size(row.catalogSize)) return out('INVALID_CATALOG_SIZE','error');
  if(Object.hasOwn(row,'measurement')&&(!object(row.measurement)||!keys(row.measurement,['basis','count'])||
      !basisNames.has(row.measurement.basis)||!size(row.measurement.count))) return out('INVALID_MEASUREMENT','error');
  if(!hasSize) return out('CATALOG_SIZE_NOT_DECLARED');
  if(!Object.hasOwn(row,'measurement')) return out('MEASUREMENT_NOT_RECORDED');
  const {basis,count}=row.measurement;
  if(basis!=='raw_bytes') return out('MEASUREMENT_BASIS_INCOMPARABLE');
  return count===row.catalogSize?out('RESOURCE_SIZE_MATCH'):out('RESOURCE_SIZE_MISMATCH','error');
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
