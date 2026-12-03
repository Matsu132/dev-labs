import {buildGraph} from './index.js';
import type {CodeGraph} from './index.js';
import {resultEnvelope} from './query.js';

const maxRows=40;
const directory=(file:string)=>file.includes('/')?file.slice(0,file.indexOf('/')):'.';
const ordered=(a:string,b:string)=>a<b?-1:a>b?1:0;

function summarize(graph:CodeGraph,limit:number){
  const seen=new Set<string>();
  const groups=new Map<string,{from:string;to:string;filePairs:number}>();
  for(const edge of graph.edges){
    if(edge.typeOnly)continue;
    const from=directory(edge.from),to=directory(edge.to);
    if(from===to)continue;
    const pair=JSON.stringify([edge.from,edge.to]);
    if(seen.has(pair))continue;
    seen.add(pair);
    const key=JSON.stringify([from,to]);
    const row=groups.get(key)??{from,to,filePairs:0};
    row.filePairs++;
    groups.set(key,row);
  }
  const ranked=[...groups.values()].sort((a,b)=>b.filePairs-a.filePairs||ordered(a.from,b.from)||ordered(a.to,b.to));
  return {total:ranked.length,truncated:ranked.length>limit,pairs:ranked.slice(0,limit)};
}

try{
  const [root,size]=process.argv.slice(2);
  if(!root||process.argv.length>4){
    throw Error('Usage: node dist/directory-coupling.js <source-directory> [limit]');
  }
  const limit=size===undefined?maxRows:Number(size);
  if(size!==undefined&&(!/^[0-9]+$/.test(size)||!Number.isInteger(limit)||limit<1||limit>maxRows)){
    throw Error('Invalid limit: expected an integer from 1 to 40');
  }
  const result=resultEnvelope(summarize(await buildGraph(root),limit));
  if(result.isError)throw Error('Directory summary exceeds the 16 KiB response budget; use a smaller limit');
  process.stdout.write(result.content[0].text+'\n');
}catch(error){
  console.error(error instanceof Error?error.message:'Directory summary failed');
  process.exitCode=1;
}
