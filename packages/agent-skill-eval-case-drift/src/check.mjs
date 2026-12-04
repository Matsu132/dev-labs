const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const nonblank=value=>typeof value==='string'&&!!value.trim();
const namePattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
export function readCases(value){
  if(!plain(value)||typeof value.skill_name!=='string'||value.skill_name.length>64||
     !namePattern.test(value.skill_name)||!Array.isArray(value.evals)||value.evals.length>128)throw Error('Invalid saved case file');
  const groups=new Map();
  for(const [index,row] of value.evals.entries()){
    if(!plain(row)||!Number.isSafeInteger(row.id)||!nonblank(row.prompt)||!nonblank(row.expected_output))throw Error('Invalid case');
    const list=groups.get(row.id)??[];
    list.push({index,prompt:row.prompt,expected:row.expected_output});
    groups.set(row.id,list);
  }
  return {name:value.skill_name,groups};
}

export function compare(before,after){
  if(before.name!==after.name)return {paired:null,findings:[{code:'SKILL_MISMATCH'}]};
  const findings=[];
  let paired=0;
  const add=(code,a,b)=>findings.push({code,before:a,after:b});
  for(const id of new Set([...before.groups.keys(),...after.groups.keys()])){
    const a=before.groups.get(id)??[],b=after.groups.get(id)??[];
    if(a.length>1||b.length>1){
      for(const row of a)if(a.length>1)add('DUPLICATE_CASE_ID',row.index,null);
      for(const row of b)if(b.length>1)add('DUPLICATE_CASE_ID',null,row.index);
      continue;
    }
    if(!a.length){add('CASE_ADDED',null,b[0].index);continue;}
    if(!b.length){add('CASE_REMOVED',a[0].index,null);continue;}
    paired++;
    if(a[0].prompt!==b[0].prompt)add('PROMPT_CHANGED',a[0].index,b[0].index);
    if(a[0].expected!==b[0].expected)add('EXPECTED_OUTPUT_CHANGED',a[0].index,b[0].index);
  }
  return {paired,findings};
}
