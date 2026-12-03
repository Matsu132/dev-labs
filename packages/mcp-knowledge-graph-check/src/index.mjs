const maxEntities=4096;
const maxRelations=16384;
const maxObservations=32768;
const maxEntityObservations=512;
const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const only=(value,keys)=>Object.keys(value).every(key=>keys.includes(key));
const label=value=>typeof value==='string'&&value.length<=256&&value.trim().length>0;
const invalid=(code='INVALID_FIXTURE',where={})=>({exit:2,findings:[{code,...where}]});

function validate(input){
  if(!object(input)||!only(input,['entities','relations','requireObservations'])||
    !Array.isArray(input.entities)||input.entities.length>maxEntities||
    !Array.isArray(input.relations)||input.relations.length>maxRelations||
    (Object.hasOwn(input,'requireObservations')&&typeof input.requireObservations!=='boolean'))return invalid();
  let observationCount=0;
  for(const [entity,value] of input.entities.entries()){
    if(!object(value)||!only(value,['name','entityType','observations'])||
      !label(value.name)||!label(value.entityType)||!Array.isArray(value.observations)||
      value.observations.length>maxEntityObservations||
      !value.observations.every(text=>typeof text==='string'&&text.length<=2048))return invalid('INVALID_ENTITY',{entity});
    observationCount+=value.observations.length;
    if(observationCount>maxObservations)return invalid();
  }
  for(const [relation,value] of input.relations.entries()){
    if(!object(value)||!only(value,['from','to','relationType'])||
      !label(value.from)||!label(value.to)||!label(value.relationType))return invalid('INVALID_RELATION',{relation});
  }
}

/** Validate offline graph structure and exact identifier relationships without echoing values. */
export function checkKnowledgeGraph(input){
  const failure=validate(input);
  if(failure)return failure;
  const names=new Map(),relations=new Map(),types=new Map(),findings=[];
  for(const [entity,value] of input.entities.entries()){
    const previous=names.get(value.name);
    if(previous===undefined)names.set(value.name,entity);
    else findings.push({code:'DUPLICATE_ENTITY_NAME',entity,previousEntity:previous});
    if(input.requireObservations===true&&value.observations.length===0){
      findings.push({code:'MISSING_REQUIRED_OBSERVATIONS',entity});
    }
  }
  for(const [relation,value] of input.relations.entries()){
    for(const endpoint of ['from','to']){
      if(!names.has(value[endpoint]))findings.push({code:'UNKNOWN_RELATION_ENDPOINT',relation,endpoint});
    }
    const signature=JSON.stringify([value.from,value.to,value.relationType]);
    const first=relations.get(signature);
    if(first===undefined)relations.set(signature,relation);
    else findings.push({code:'DUPLICATE_RELATION',relation,previousRelation:first});

    const kind=value.relationType.trim().toLowerCase();
    const group=types.get(kind);
    if(!group)types.set(kind,{first:relation,spellings:new Set([value.relationType])});
    else if(!group.spellings.has(value.relationType)){
      group.spellings.add(value.relationType);
      findings.push({code:'RELATION_TYPE_VARIANT',relation,previousRelation:group.first});
    }
  }
  return {exit:findings.length?1:0,findings};
}
