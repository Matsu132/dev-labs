const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const normalized=v=>v.trim().replace(/\s+/gu,' ').toLowerCase();
const validName=/^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const malformed=()=>{throw Error('Invalid saved skill descriptions');};

export function checkDescriptions(value){
  if(!plain(value)||Object.keys(value).length!==1||!Array.isArray(value.skills)||value.skills.length>1000)malformed();
  const exact=new Map(),folded=new Map();
  const add=(collection,key,name)=>{
    const names=collection.get(key)??new Set();
    names.add(name);
    collection.set(key,names);
  };
  const rows=value.skills.map(row=>{
    if(!plain(row)||Object.keys(row).length!==2||
       typeof row.name!=='string'||row.name.length>64||!validName.test(row.name)||
       typeof row.description!=='string'||!row.description.trim()||[...row.description].length>1024)malformed();
    const key=normalized(row.description);
    add(exact,row.description,row.name);
    add(folded,key,row.name);
    return [exact.get(row.description),folded.get(key)];
  });
  const findings=[];
  for(const [index,[rawNames,normalizedNames]] of rows.entries()){
    if(rawNames.size>1)findings.push({code:'EXACT_DESCRIPTION_MATCH',index});
    else if(normalizedNames.size>1)findings.push({code:'NORMALIZED_DESCRIPTION_MATCH',index});
  }
  return findings;
}
