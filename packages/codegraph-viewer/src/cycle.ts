#!/usr/bin/env node
import {buildGraph} from './index.js';
import {resultEnvelope} from './query.js';

const maxHops=128;

async function explainCycle(root:string,file:string){
  const graph=await buildGraph(root);
  if(!graph.nodes.some(node=>node.id===file))throw Error('Unknown indexed file');
  const group=graph.cycles.find(members=>members.includes(file));
  if(!group)return {file,cycle:null};
  const members=new Set(group);
  const incoming=new Map(group.map(id=>[id,new Set<string>()]));
  const outgoing=new Map(group.map(id=>[id,new Set<string>()]));
  for(const edge of graph.edges){
    if(edge.typeOnly||!members.has(edge.from)||!members.has(edge.to))continue;
    outgoing.get(edge.from)!.add(edge.to);
    incoming.get(edge.to)!.add(edge.from);
  }

  // Reverse breadth-first search finds distance back to the seed without enumerating cycles.
  const distance=new Map([[file,0]]);
  const queue=[file];
  for(let index=0;index<queue.length;index++){
    const next=queue[index];
    for(const previous of incoming.get(next)!){
      if(distance.has(previous))continue;
      distance.set(previous,distance.get(next)!+1);
      queue.push(previous);
    }
  }
  const first=[...outgoing.get(file)!].sort().sort((a,b)=>distance.get(a)!-distance.get(b)!)[0];
  const hopCount=distance.get(first)!+1;
  if(hopCount>maxHops)throw Error('Cycle explanation exceeds 128 hops');
  const cycle=[file,first];
  let current=first;
  while(current!==file){
    const next=[...outgoing.get(current)!].filter(id=>distance.get(id)===distance.get(current)!-1).sort()[0];
    cycle.push(next);
    current=next;
  }
  return {file,cycle};
}

try{
  const [root,file]=process.argv.slice(2);
  if(process.argv.length!==4||!root||!file)throw Error('Usage: node dist/cycle.js <source-directory> <relative-file>');
  const result=resultEnvelope(await explainCycle(root,file));
  if(result.isError)throw Error('Cycle explanation exceeds response budget');
  process.stdout.write(result.content[0].text+'\n');
}catch(error){
  console.error(error instanceof Error?error.message:'Cycle explanation failed');
  process.exitCode=1;
}
