const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,w)=>object(v)&&Object.keys(v).length===w.length&&w.every(k=>Object.hasOwn(v,k));
const idOk=id=>typeof id==='string'?/^[A-Za-z0-9_.-]{1,128}$/u.test(id):Number.isSafeInteger(id);
function read(value,group,label){
  if(!keys(value,[group])||!Array.isArray(value[group])||value[group].length>2000)throw Error('Invalid fixture');
  const map=new Map();
  for(const [index,row] of value[group].entries()){
    if(!keys(row,['id',label])||!idOk(row.id)||typeof row[label]!=='boolean')throw Error('Invalid row');
    const group=map.get(row.id)??[];
    group.push({index,value:row[label]});
    map.set(row.id,group);
  }
  return map;
}
export const readExpected=value=>read(value,'cases','should_trigger');
export const readObserved=value=>read(value,'observations','triggered');

export function aggregate(expected,observed){
  const findings=[];
  const counts={truePositive:0,falsePositive:0,trueNegative:0,falseNegative:0};
  const push=(code,side,index)=>findings.push({code,side,index});
  for(const [id,rows] of expected){
    const outcomes=observed.get(id)??[];
    if(rows.length>1)for(const row of rows)push('DUPLICATE_EXPECTED_ID','expected',row.index);
    if(!outcomes.length)for(const row of rows)push('UNOBSERVED_CASE','expected',row.index);
    if(rows.length!==1||outcomes.length!==1)continue;
    if(rows[0].value)counts[outcomes[0].value?'truePositive':'falseNegative']++;
    else counts[outcomes[0].value?'falsePositive':'trueNegative']++;
  }
  for(const [id,rows] of observed){
    for(const row of rows){
      if(rows.length>1)push('DUPLICATE_OBSERVED_ID','observed',row.index);
      if(!expected.has(id))push('UNKNOWN_OBSERVED_ID','observed',row.index);
    }
  }
  const {truePositive:tp,falsePositive:fp,trueNegative:tn,falseNegative:fn}=counts;
  const metric=(numerator,denominator)=>({numerator,denominator,rate:denominator?numerator/denominator:null});
  return {matched:tp+fp+tn+fn,counts,rates:{
    accuracy:metric(tp+tn,tp+fp+tn+fn),
    precision:metric(tp,tp+fp),
    recall:metric(tp,tp+fn),
    falsePositiveRate:metric(fp,fp+tn),
    falseNegativeRate:metric(fn,fn+tp),
  },findings};
}
