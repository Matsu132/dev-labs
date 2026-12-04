const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const idPattern=/^[A-Za-z0-9_.-]{1,128}$/u;
function read(value,kind){
  if(!object(value)||!Array.isArray(value.checks)||value.checks.length>1000)throw Error('Invalid check collection');
  const result=new Map();
  for(const [index,row] of value.checks.entries()){
    if(!object(row)||typeof row.id!=='string'||!idPattern.test(row.id)||
      typeof (kind==='rubric'?row.required:row.pass)!=='boolean')throw Error('Invalid check row');
    const group=result.get(row.id)??[];
    group.push({index,required:kind==='rubric'&&row.required});
    result.set(row.id,group);
  }
  return result;
}
export const readRubric=value=>read(value,'rubric');
export const readJudgments=value=>read(value,'judgment');

export function compare(rubric,judgments){
  const findings=[];
  let matched=0;
  const add=(code,side,index)=>findings.push({code,side,index});
  for(const [id,rows] of rubric){
    const observed=judgments.get(id)??[];
    if(rows.length>1){
      for(const row of rows)add('DUPLICATE_EXPECTED_CHECK','rubric',row.index);
    }else if(observed.length===0){
      add(rows[0].required?'MISSING_REQUIRED_CHECK':'OPTIONAL_CHECK_OMITTED','rubric',rows[0].index);
    }else if(observed.length===1){
      matched++;
    }
  }
  for(const [id,rows] of judgments){
    for(const row of rows){
      if(rows.length>1)add('DUPLICATE_JUDGMENT','judgments',row.index);
      if(!rubric.has(id))add('UNKNOWN_JUDGMENT','judgments',row.index);
    }
  }
  return {matched,findings};
}
