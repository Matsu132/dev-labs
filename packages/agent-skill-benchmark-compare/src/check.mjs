const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const nonnegative=v=>Number.isSafeInteger(v)&&v>=0;
const bad=()=>{throw Error('Invalid saved benchmark');};
export function readBenchmark(report){
  if(!isObject(report)||!Array.isArray(report.runs)||report.runs.length>512)bad();
  const groups=new Map();
  for(const [index,row] of report.runs.entries()){
    if(!isObject(row)||!Number.isSafeInteger(row.eval_id)||!nonnegative(row.run_number)||
       typeof row.configuration!=='string'||row.configuration.length>128||
       !row.configuration.trim()||!isObject(row.result))bad();
    const {pass_rate:rate,passed,failed,total}=row.result;
    if(!nonnegative(passed)||!nonnegative(failed)||!nonnegative(total)||
       passed!==total-failed||!Number.isFinite(rate)||rate<0||rate>1)bad();
    const key=JSON.stringify([row.eval_id,row.configuration,row.run_number]);
    const entries=groups.get(key)??[];
    entries.push({index,passed,total,passRate:rate});
    groups.set(key,entries);
  }
  return groups;
}

export function compare(before,after){
  const findings=[];
  let matched=0;
  for(const key of new Set([...before.keys(),...after.keys()])){
    const a=before.get(key)??[],b=after.get(key)??[];
    if(a.length>1||b.length>1){
      for(const [side,list] of [['before',a],['after',b]]){
        if(list.length>1)for(const row of list)findings.push({code:'DUPLICATE_RUN',side,index:row.index});
      }
      // An ambiguous tuple cannot safely be matched even if the other side has one row.
      if(a.length===1)findings.push({code:'UNMATCHED_RUN',side:'before',index:a[0].index});
      if(b.length===1)findings.push({code:'UNMATCHED_RUN',side:'after',index:b[0].index});
      continue;
    }
    if(!a.length||!b.length){
      findings.push({code:'UNMATCHED_RUN',side:a.length?'before':'after',index:(a[0]??b[0]).index});
      continue;
    }
    matched++;
    const [base]=a,[next]=b;
    const codes=[];
    if(base.total!==next.total)codes.push('DENOMINATOR_CHANGED');
    if(base.total===0||next.total===0)codes.push('UNSCORED_PAIR');
    else {
      const oldPass=base.passed===base.total,newPass=next.passed===next.total;
      if(oldPass&&!newPass)codes.push('PASS_TO_FAIL');
      if(!oldPass&&newPass)codes.push('FAIL_TO_PASS');
      if(base.passRate!==next.passRate)codes.push('PASS_RATE_CHANGED');
    }
    if(codes.length)findings.push({codes,before:base,after:next});
  }
  return {matched,findings};
}
