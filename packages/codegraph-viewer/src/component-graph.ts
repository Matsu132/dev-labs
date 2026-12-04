import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {findCycles,type GraphEdge} from './index.js';
import {resultEnvelope} from './query.js';

const maxBytes=8*1024*1024,maxNodes=500,maxEdges=10000;
const usage='Usage: node dist/component-graph.js <saved-codegraph.json>';
const isRecord=(value:unknown):value is Record<string,unknown>=>
  value!==null&&typeof value==='object'&&!Array.isArray(value);
const isId=(value:unknown):value is string=>
  typeof value==='string'&&!value.includes('\0')&&!/^[a-zA-Z]:[\\/]/.test(value)&&
  !value.startsWith('\\\\')&&!value.split('/').some(part=>!part||part==='.'||part==='..');
const isKind=(value:unknown):value is GraphEdge['kind']=>
  value==='import'||value==='export'||value==='dynamic'||value==='require';
const lexical=(a:string,b:string)=>a<b?-1:a>b?1:0;

async function readGraph(filename:string){
  const fd=await open(filename,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  let input:unknown;
  try{
    const stat=await fd.stat();
    if(!stat.isFile()||stat.size>maxBytes)throw Error();
    const buffer=Buffer.alloc(maxBytes+1);
    let length=0;
    while(length<buffer.length){
      const {bytesRead}=await fd.read(buffer,length,buffer.length-length,null);
      if(!bytesRead)break;
      length+=bytesRead;
    }
    if(length>maxBytes)throw Error();
    input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,length)));
  }finally{await fd.close();}
  if(!isRecord(input)||!Array.isArray(input.nodes)||input.nodes.length>maxNodes||
    !Array.isArray(input.edges)||input.edges.length>maxEdges||
    !Array.isArray(input.cycles)||!Array.isArray(input.unresolved))throw Error();
  const nodes=new Set<string>();
  for(const node of input.nodes as unknown[]){
    if(!isRecord(node)||!isId(node.id)||nodes.has(node.id))throw Error();
    nodes.add(node.id);
  }
  const edges:GraphEdge[]=[];
  for(const edge of input.edges as unknown[]){
    if(!isRecord(edge)||typeof edge.from!=='string'||!nodes.has(edge.from)||
      typeof edge.to!=='string'||!nodes.has(edge.to)||!isKind(edge.kind)||typeof edge.typeOnly!=='boolean')throw Error();
    if(!edge.typeOnly)edges.push({from:edge.from,to:edge.to,kind:edge.kind,typeOnly:false});
  }
  return {nodes:[...nodes].sort(lexical),edges};
}

function condense({nodes,edges}:Awaited<ReturnType<typeof readGraph>>){
  const cycles=findCycles(nodes,edges);
  const grouped=new Set(cycles.flat());
  const orderedGroups=[
    ...cycles.map(files=>({files,cyclic:true})),
    ...nodes.filter(id=>!grouped.has(id)).map(id=>({files:[id],cyclic:false})),
  ].sort((a,b)=>lexical(a.files[0],b.files[0]));
  const components=orderedGroups.map((group,id)=>({id,...group}));
  const membership=new Map(components.flatMap(({id,files})=>files.map(file=>[file,id] as const)));
  const outgoing=components.map(()=>new Set<number>());
  const indegree=components.map(()=>0);
  for(const edge of edges){
    const from=membership.get(edge.from)!,to=membership.get(edge.to)!;
    if(from!==to&&!outgoing[from].has(to)){
      outgoing[from].add(to);
      indegree[to]++;
    }
  }
  const crossEdges=outgoing.flatMap((targets,from)=>[...targets].sort((a,b)=>a-b).map(to=>({from,to})));
  const ready=indegree.flatMap((degree,id)=>degree===0?[id]:[]);
  const topologicalOrder:number[]=[];
  while(ready.length){
    const next=ready.shift()!;
    topologicalOrder.push(next);
    for(const to of outgoing[next]){
      if(--indegree[to]===0)ready.push(to);
    }
    ready.sort((a,b)=>a-b);
  }
  return {edgeDirection:'importer-to-dependency',components,edges:crossEdges,topologicalOrder};
}

try{
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==='--help'){
    console.log(usage);
  }else{
    if(args.length!==1||!args[0]||args[0].startsWith('-'))throw Error(usage);
    const graph=await readGraph(args[0]).catch(()=>{
      throw Error('Invalid graph: expected a regular local Codegraph JSON report up to 8 MiB');
    });
    const report=resultEnvelope(condense(graph));
    if(report.isError)throw Error('Component graph exceeds the 16 KiB response budget');
    process.stdout.write(report.content[0].text+'\n');
  }
}catch(error){
  console.error(error instanceof Error?error.message:'Component graph failed');
  process.exitCode=1;
}
