const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fold=s=>s.replace(/[A-Z]/g,letter=>letter.toLowerCase());
const createDirectory=()=>({children:new Map(),folded:new Map()});
const bad=()=>{throw Error('Invalid saved path fixture');};

function read(value){
  if(!record(value)||Object.keys(value).length!==1||!Array.isArray(value.entries)||value.entries.length>2000)bad();
  return value.entries.map(row=>{
    if(!record(row)||Object.keys(row).length!==2||typeof row.path!=='string'||row.path.length>512||
       /[\\:\u0000-\u001f\u007f]/u.test(row.path)||!['file','directory'].includes(row.kind))bad();
    const parts=row.path.split('/');
    if(parts.length>64||parts.some(p=>!p||p==='.'||p==='..'))bad();
    return {parts,kind:row.kind};
  });
}

export function checkPaths(value){
  const root=createDirectory(), findings=[];
  for(const [index,{parts,kind}] of read(value).entries()){
    let directory=root;
    for(const [segment,name] of parts.entries()){
      const type=segment+1===parts.length?kind:'directory';
      const folded=fold(name);
      let group=directory.folded.get(folded);
      if(!group){group={file:new Map(),directory:new Map()};directory.folded.set(folded,group);}
      const current=group[type],other=group[type==='file'?'directory':'file'];
      if(!current.has(name)){
        const prior=current.values().next().value;
        if(prior!==undefined)findings.push({code:type==='file'?'FILE_CASE_COLLISION':'DIRECTORY_CASE_COLLISION',index,segment,firstIndex:prior});
        const mixed=other.values().next().value;
        if(mixed!==undefined)findings.push({code:'FILE_DIRECTORY_COLLISION',index,segment,firstIndex:mixed});
        current.set(name,index);
      }
      if(type==='directory'){
        if(!directory.children.has(name))directory.children.set(name,createDirectory());
        // Preserve the exact spelling as namespace identity. The alias
        // collision is reported here, so descendants need not be conflated.
        directory=directory.children.get(name);
      }
    }
  }
  return findings;
}
