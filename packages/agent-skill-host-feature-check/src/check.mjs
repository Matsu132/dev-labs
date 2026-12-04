const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const only=(value,keys)=>plain(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
const idPattern=/^[A-Za-z0-9_.-]{1,128}$/u;
function read(value,category,label){
  if(!only(value,[category])||!Array.isArray(value[category])||value[category].length>1000)throw Error('Invalid saved rows');
  const rows=new Map();
  for(const [index,row] of value[category].entries()){
    if(!only(row,['id',label])||typeof row.id!=='string'||!idPattern.test(row.id)||
       typeof row[label]!=='boolean'||rows.has(row.id))throw Error('Invalid row');
    rows.set(row.id,{index,value:row[label]});
  }
  return rows;
}
export const readRequirements=value=>read(value,'requirements','required');
export const readFeatures=value=>read(value,'features','available');

export function compare(requirements,features){
  const outcomes=[];
  let allRequiredSupported=true;
  for(const [id,{index,value:required}] of requirements){
    const host=features.get(id);
    const status=!host?'UNRECORDED':host.value?'SUPPORTED':'UNSUPPORTED';
    if(required&&status!=='SUPPORTED')allRequiredSupported=false;
    outcomes.push({index,featureIndex:host?.index??null,requirement:required?'REQUIRED':'OPTIONAL',status});
  }
  return {allRequiredSupported,outcomes};
}
