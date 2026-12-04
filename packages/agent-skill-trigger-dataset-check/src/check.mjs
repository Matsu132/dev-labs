const partitions=['train','held_out'];
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exactKeys=(v,keys)=>record(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const normalized=value=>value.trim().replace(/\s+/gu,' ').toLowerCase();
const bad=()=>{throw Error('Invalid saved synthetic dataset');};

export function checkDataset(value){
  if(!exactKeys(value,partitions))bad();
  const rows=[],groups=new Map(),coverage=new Map();
  for(const partition of partitions){
    const cases=value[partition];
    if(!Array.isArray(cases)||cases.length>512)bad();
    let mask=0;
    for(const [index,item] of cases.entries()){
      if(!exactKeys(item,['query','should_trigger'])||typeof item.query!=='string'||
         item.query.length>4096||!item.query.trim()||typeof item.should_trigger!=='boolean')bad();
      const key=normalized(item.query),label=item.should_trigger?1:2;
      let group=groups.get(key);
      if(!group){group={mask:0,train:new Set(),held_out:new Set()};groups.set(key,group);}
      group.mask|=label;
      group[partition].add(item.query);
      mask|=label;
      rows.push({partition,index,raw:item.query,group});
    }
    coverage.set(partition,mask);
  }
  const findings=[];
  const add=(code,partition,index)=>findings.push({code,partition,index});
  for(const {partition,index,raw,group} of rows){
    const other=group[partition==='train'?'held_out':'train'];
    if(other.has(raw))add('EXACT_CROSS_PARTITION',partition,index);
    else if(other.size)add('NORMALIZED_CROSS_PARTITION',partition,index);
    if(group.mask===3)add('CONFLICTING_LABEL',partition,index);
  }
  for(const partition of partitions){
    const mask=coverage.get(partition);
    if(!(mask&1))add('MISSING_POSITIVE',partition,null);
    if(!(mask&2))add('MISSING_NEGATIVE',partition,null);
  }
  return findings;
}
