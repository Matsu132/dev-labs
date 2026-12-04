const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fields=(value,names)=>record(value)&&Object.keys(value).length===names.length&&names.every(name=>Object.hasOwn(value,name));
const keyPattern=/^[A-Za-z0-9_.-]{1,128}$/u;
const namePattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function readSnapshot(value){
  if(!fields(value,['skills'])||!Array.isArray(value.skills)||value.skills.length>1000)throw Error('Invalid snapshot');
  const result=new Map();
  for(const [index,row] of value.skills.entries()){
    if(!fields(row,['key','name','description'])||typeof row.key!=='string'||!keyPattern.test(row.key)||
       typeof row.name!=='string'||row.name.length>64||!namePattern.test(row.name)||
       typeof row.description!=='string'||!row.description.trim()||[...row.description].length>1024||
       result.has(row.key))throw Error('Invalid metadata row');
    result.set(row.key,{index,name:row.name,description:row.description});
  }
  return result;
}

export function compare(authored,catalog){
  const findings=[];
  let paired=0;
  for(const [key,source] of authored){
    const displayed=catalog.get(key);
    if(!displayed){findings.push({code:'MISSING_CATALOG_ROW',authored:source.index,catalog:null});continue;}
    const add=code=>findings.push({code,authored:source.index,catalog:displayed.index});
    paired++;
    if(source.name!==displayed.name)add('NAME_MISMATCH');
    if(source.description!==displayed.description)add('DESCRIPTION_MISMATCH');
  }
  for(const [key,displayed] of catalog){
    if(!authored.has(key))findings.push({code:'MISSING_AUTHORED_ROW',authored:null,catalog:displayed.index});
  }
  return {paired,findings};
}
