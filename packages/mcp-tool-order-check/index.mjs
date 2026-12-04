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
function snapshot(s){
 if(!object(s)||!label(s.scope)||s.scope.length>256||!label(s.version)||typeof s.complete!=='boolean'||
    s.method!=='tools/list'||!object(s.result)||!Array.isArray(s.result.tools)||s.result.tools.length>1024||
    (s.result.nextCursor!==undefined&&typeof s.result.nextCursor!=='string')) throw Error();
 const names=s.result.tools.map(tool=>{
  if(!object(tool)||!label(tool.name)||tool.name.length>256) throw Error();
  return tool.name;
 });
 return names;
}
function check(f){
 if(!object(f)) throw Error();
 const {baseline,candidate}=f;
 const before=snapshot(baseline),after=snapshot(candidate);
 if(!baseline.complete||!candidate.complete||baseline.result.nextCursor!==undefined||candidate.result.nextCursor!==undefined||
    baseline.scope!==candidate.scope||baseline.version!=='2026-07-28'||candidate.version!=='2026-07-28')
  return {status:'not_comparable',findings:[{code:'SNAPSHOT_NOT_COMPARABLE'}]};
 let findings=[];
 const compare=(names,snapshotIndex)=>{
  const set=new Set();
  for(const [index,name] of names.entries()){
   if(set.has(name)) findings.push({code:'DUPLICATE_TOOL_ORDINAL',snapshotIndex,index});
   set.add(name);
  }
  return set;
 };
 const a=compare(before,0),b=compare(after,1);
 if(findings.length) return {status:'duplicate',findings};
 if(a.size!==b.size||before.some(name=>!b.has(name)))
  return {status:'set_changed',findings:[{code:'TOOL_SET_CHANGED'}]};
 findings=before.flatMap((name,index)=>name===after[index]?[]:[{code:'TOOL_ORDER_CHANGED',index}]);
 return {status:findings.length?'order_changed':'stable',findings};
}
try{
 if(process.argv.length!==3) throw Error();
 const report=check(load(process.argv[2]));
 console.log(JSON.stringify(report));
 process.exitCode=report.status==='duplicate'?1:0;
}catch{
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
