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
const standard=new Set([-32700,-32600,-32601,-32602,-32603]);
const modern=new Set([-32020,-32021,-32022]);
const retired=new Set([-32002,-32042]);
const purposes=new Set(['jsonrpc_standard','mcp_defined','application','existing_implementation']);
const keys=(o,allowed)=>Object.keys(o).every(k=>allowed.includes(k));
function category(code){
 if(standard.has(code)) return 'JSONRPC_STANDARD';
 if(modern.has(code)) return 'MCP_DEFINED';
 if(retired.has(code)) return 'MCP_RETIRED';
 if(code>=-32019&&code<=-32000) return 'MCP_EXISTING_IMPLEMENTATION_RANGE';
 if(code>=-32099&&code<=-32020) return 'MCP_RESERVED_UNASSIGNED';
 if(code>=-32768&&code<=-32000) return 'JSONRPC_RESERVED_OTHER';
 return 'APPLICATION_RANGE';
}
const expected={
 jsonrpc_standard:'JSONRPC_STANDARD',
 mcp_defined:'MCP_DEFINED',
 application:'APPLICATION_RANGE',
 existing_implementation:'MCP_EXISTING_IMPLEMENTATION_RANGE',
};
function check(f){
 if(!object(f)||!keys(f,['version','rows'])||f.version!=='2026-07-28'||
   !Array.isArray(f.rows)||!f.rows.length||f.rows.length>512) throw Error();
 return f.rows.map((r,index)=>{
  if(!object(r)||!keys(r,['code','purpose'])||!Number.isSafeInteger(r.code)||!purposes.has(r.purpose)) throw Error();
  const allocation=category(r.code);
  if(allocation==='MCP_RETIRED') return {code:'RETIRED_CODE_NOT_FOR_MODERN_WIRE',index,allocation,level:'error'};
  if(expected[r.purpose]!==allocation) return {code:'PURPOSE_ALLOCATION_MISMATCH',index,allocation,level:'error'};
  return {code:'PURPOSE_MATCH',index,allocation,level:'note'};
 });
}
try{
 if(process.argv.length!==3) throw Error();
 const observations=check(load(process.argv[2]));
 console.log(JSON.stringify({observations}));
 process.exitCode=observations.some(r=>r.level==='error')?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
