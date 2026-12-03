import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { resultEnvelope } from './query.js';

type Pair = {from:string; to:string};
const maxInputBytes=8*1024*1024;
const kinds=new Set(['import','export','dynamic','require']);
const isRecord=(value:unknown):value is Record<string,unknown>=>
  value!==null&&typeof value==='object'&&!Array.isArray(value);
const isRelative=(value:unknown):value is string=>
  typeof value==='string'&&!value.includes('\0')&&!/^[a-zA-Z]:[\\/]/.test(value)&&
  !value.startsWith('\\\\')&&!value.split('/').some(part=>!part||part==='.'||part==='..');
const ordered=(a:string,b:string)=>a<b?-1:a>b?1:0;

async function readPairs(filename:string){
  const handle=await open(filename,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  let input:unknown;
  try{
    if(!(await handle.stat()).isFile())throw Error('Expected a regular file');
    const data=Buffer.alloc(maxInputBytes+1);
    let length=0;
    while(length<data.length){
      const {bytesRead}=await handle.read(data,length,data.length-length,null);
      if(!bytesRead)break;
      length+=bytesRead;
    }
    if(length>maxInputBytes)throw Error('Report too large');
    input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,length)));
  }finally{await handle.close();}
  if(!isRecord(input)||!Array.isArray(input.nodes)||input.nodes.length>500||
    !Array.isArray(input.edges)||input.edges.length>10000||
    !Array.isArray(input.cycles)||!Array.isArray(input.unresolved))throw Error('Invalid graph report');
  const ids=new Set<string>();
  for(const value of input.nodes as unknown[]){
    if(!isRecord(value)||!isRelative(value.id)||ids.has(value.id))throw Error('Invalid node');
    ids.add(value.id);
  }
  const pairs=new Map<string,Pair>();
  for(const value of input.edges as unknown[]){
    if(!isRecord(value)||typeof value.from!=='string'||typeof value.to!=='string'||
      !ids.has(value.from)||!ids.has(value.to)||typeof value.kind!=='string'||!kinds.has(value.kind)||
      typeof value.typeOnly!=='boolean')throw Error('Invalid edge');
    if(!value.typeOnly)pairs.set(JSON.stringify([value.from,value.to]),{from:value.from,to:value.to});
  }
  return pairs;
}

try{
  const [beforeFile,afterFile]=process.argv.slice(2);
  if(process.argv.length!==4||!beforeFile||!afterFile)throw Error('Usage: node dist/compare.js <before.json> <after.json>');
  const load=(filename:string,side:'before'|'after')=>readPairs(filename).catch(()=>{
    throw Error('Invalid '+side+' report: expected a local Codegraph JSON file up to 8 MiB');
  });
  const before=await load(beforeFile,'before');
  const after=await load(afterFile,'after');
  const difference=(left:Map<string,Pair>,right:Map<string,Pair>)=>
    [...left].filter(([key])=>!right.has(key)).map(([,pair])=>pair)
      .sort((a,b)=>ordered(a.from,b.from)||ordered(a.to,b.to));
  const result=resultEnvelope({added:difference(after,before),removed:difference(before,after)});
  if(result.isError)throw Error('Comparison exceeds the 16 KiB response budget');
  process.stdout.write(result.content[0].text+'\n');
}catch(error){
  console.error(error instanceof Error?error.message:'Comparison failed');
  process.exitCode=1;
}
