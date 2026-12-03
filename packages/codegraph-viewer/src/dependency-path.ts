import {buildGraph,type CodeGraph} from './index.js';
import {resultEnvelope} from './query.js';

const defaultDepth=4,maxDepth=16;

function shortestRuntimePath(graph:CodeGraph,from:string,to:string,depth:number){
  const outgoing=new Map(graph.nodes.map(node=>[node.id,new Set<string>()]));
  if(!outgoing.has(from)||!outgoing.has(to))throw Error('Unknown indexed source or target file');
  for(const edge of graph.edges){
    if(!edge.typeOnly)outgoing.get(edge.from)!.add(edge.to);
  }

  const queue=[{file:from,distance:0}];
  const previous=new Map<string,string|null>([[from,null]]);
  for(let i=0;i<queue.length;i++){
    const {file,distance}=queue[i];
    if(file===to){
      const path:string[]=[];
      for(let current:string|null=file;current!==null;current=previous.get(current)!)path.push(current);
      return path.reverse();
    }
    if(distance===depth)continue;
    for(const next of [...outgoing.get(file)!].sort()){
      if(previous.has(next))continue;
      previous.set(next,file);
      queue.push({file:next,distance:distance+1});
    }
  }
  return null;
}

try{
  const [root,from,to,rawDepth]=process.argv.slice(2);
  if(!root||!from||!to||process.argv.length>6){
    throw Error('Usage: node dist/dependency-path.js <source-directory> <from> <to> [depth]');
  }
  const depth=rawDepth===undefined?defaultDepth:Number(rawDepth);
  if(rawDepth!==undefined&&(!/^[0-9]+$/.test(rawDepth)||!Number.isInteger(depth)||depth<1||depth>maxDepth)){
    throw Error('Invalid depth: expected an integer from 1 to 16');
  }
  const path=shortestRuntimePath(await buildGraph(root),from,to,depth);
  const result=resultEnvelope({from,to,maxDepth:depth,path});
  if(result.isError)throw Error('Dependency path exceeds the 16 KiB response budget');
  process.stdout.write(result.content[0].text+'\n');
}catch(error){
  console.error(error instanceof Error?error.message:'Dependency path lookup failed');
  process.exitCode=1;
}
