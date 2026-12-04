import {buildGraph,type CodeGraph} from './index.js';
import {resultEnvelope} from './query.js';

const maxEntrypoints=16,maxCandidates=40;
const usage='Usage: node dist/entrypoint-reachability.js <source-directory> <entry> [entry ...]';

function analyze(graph:CodeGraph,entrypoints:string[]){
  const outgoing=new Map(graph.nodes.map(({id})=>[id,new Set<string>()]));
  if(entrypoints.some(id=>!outgoing.has(id)))throw Error('Unknown indexed entrypoint');
  for(const {from,to,typeOnly} of graph.edges){
    if(!typeOnly)outgoing.get(from)!.add(to);
  }

  const queue=[...entrypoints];
  const reached=new Set(queue);
  for(let i=0;i<queue.length;i++){
    for(const next of outgoing.get(queue[i])!){
      if(reached.has(next))continue;
      reached.add(next);
      queue.push(next);
    }
  }
  const unreachable=[...outgoing.keys()].filter(id=>!reached.has(id)).sort();
  const unresolvedFromReachable=graph.unresolved.filter(edge=>reached.has(edge.from)).length;
  return {
    entrypoints,
    reachableCount:reached.size,
    unreachableCount:unreachable.length,
    unresolvedFromReachable,
    truncated:unreachable.length>maxCandidates,
    candidates:unreachable.slice(0,maxCandidates),
  };
}

try{
  const [root,...entries]=process.argv.slice(2);
  if(!root||entries.length<1||entries.length>maxEntrypoints)throw Error(usage);
  const entrypoints=[...new Set(entries)].sort();
  const graph=await buildGraph(root);
  const result=resultEnvelope(analyze(graph,entrypoints));
  if(result.isError)throw Error('Entrypoint reachability exceeds the 16 KiB response budget');
  process.stdout.write(result.content[0].text+'\n');
}catch(error){
  console.error(error instanceof Error?error.message:'Entrypoint reachability lookup failed');
  process.exitCode=1;
}
