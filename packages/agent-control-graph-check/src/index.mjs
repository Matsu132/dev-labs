const object=v=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const portable=v=>typeof v==='string'&&v.length>=1&&v.length<=128&&!/[^A-Za-z0-9._-]/.test(v);
const only=(v,fields)=>Object.keys(v).every(key=>fields.includes(key));
const invalid=()=>({exit:2,findings:[{code:'INVALID_GRAPH'}]});

function reachable(starts,adjacent){
  const visited=new Set(starts),pending=[...visited];
  while(pending.length){
    for(const next of adjacent.get(pending.pop())??[]){
      if(!visited.has(next)){
        visited.add(next);
        pending.push(next);
      }
    }
  }
  return visited;
}

export function checkGraph(input){
  if(!object(input)||!only(input,['nodes','entry','terminals','edges'])||!portable(input.entry)||
     !Array.isArray(input.nodes)||input.nodes.length>4096||
     !Array.isArray(input.edges)||input.edges.length>16384||
     !Array.isArray(input.terminals)||input.terminals.length>4096||!input.terminals.every(portable))return invalid();
  const {nodes,entry,terminals,edges}=input;
  if(nodes.some(node=>!object(node)||!only(node,['id','kind'])||!portable(node.id)||!portable(node.kind)))return invalid();

  let branches=0;
  for(const edge of edges){
    if(!object(edge)||!only(edge,['from','to','branches'])||!portable(edge.from)||!portable(edge.to))return invalid();
    if(Object.hasOwn(edge,'branches')){
      if(!Array.isArray(edge.branches)||edge.branches.length>128||!edge.branches.every(portable))return invalid();
      branches+=edge.branches.length;
      if(branches>32768)return invalid();
    }
  }

  const findings=[],known=new Map(),out=new Map(),back=new Map();
  for(const [node,{id}] of nodes.entries()){
    if(known.has(id))findings.push({code:'DUPLICATE_NODE_ID',node,id,previousNode:known.get(id)});
    else{
      known.set(id,node);
      out.set(id,new Set());
      back.set(id,new Set());
    }
  }
  if(!known.has(entry))findings.push({code:'UNKNOWN_ENTRY'});
  const validTerminals=new Set();
  for(const [terminal,target] of terminals.entries()){
    if(!known.has(target))findings.push({code:'UNKNOWN_TERMINAL',terminal});
    else validTerminals.add(target);
  }
  for(const [edge,{from,to}] of edges.entries()){
    if(!known.has(from))findings.push({code:'UNKNOWN_EDGE_NODE',edge,endpoint:'from'});
    if(!known.has(to))findings.push({code:'UNKNOWN_EDGE_NODE',edge,endpoint:'to'});
    if(known.has(from)&&known.has(to)){
      out.get(from).add(to);
      back.get(to).add(from);
    }
  }
  for(const [edge,{from,branches}] of edges.entries()){
    if(branches===undefined)continue;
    if(branches.length===0)findings.push({code:'EMPTY_BRANCH_LIST',edge});
    for(const [branch,target] of branches.entries()){
      if(!known.has(target))findings.push({code:'UNKNOWN_BRANCH_NODE',edge,branch});
      else if(known.has(from)&&!out.get(from).has(target)){
        findings.push({code:'BRANCH_TARGET_NOT_AN_EDGE',edge,branch});
      }
    }
  }
  const fromEntry=known.has(entry)?reachable([entry],out):null;
  const toTerminal=reachable(validTerminals,back);
  for(const [id,node] of known){
    if(fromEntry&&!fromEntry.has(id))findings.push({code:'UNREACHABLE_NODE',node,id});
    if(!validTerminals.has(id)&&!toTerminal.has(id))findings.push({code:'NO_PATH_TO_TERMINAL',node,id});
  }
  return {exit:findings.length?1:0,findings};
}
