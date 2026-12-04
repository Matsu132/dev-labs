const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const count=v=>Number.isSafeInteger(v)&&v>=0;

export function readBenchmark(value){
  if(!record(value)||!Array.isArray(value.runs)||value.runs.length>512)throw Error('Invalid saved runs');
  const groups=new Map();
  for(const [index,row] of value.runs.entries()){
    if(!record(row)||!Number.isSafeInteger(row.eval_id)||!count(row.run_number)||
       typeof row.configuration!=='string'||!row.configuration.trim()||row.configuration.length>128||
       !record(row.result))throw Error('Invalid saved row');
    const {passed,failed,total}=row.result;
    if(!count(passed)||!count(failed)||!count(total)||passed!==total-failed)throw Error('Invalid result counts');
    const key=JSON.stringify([row.eval_id,row.configuration]);
    const group=groups.get(key)??{index,trials:new Map()};
    const trial=group.trials.get(row.run_number)??[];
    trial.push({index,outcome:total===0?'unscored':passed===total?'passed':'failed'});
    group.trials.set(row.run_number,trial);
    groups.set(key,group);
  }
  return groups;
}

export function summarize(groups){
  const summaries=[],findings=[];
  for(const {index,trials} of groups.values()){
    const counts={passed:0,failed:0,unscored:0,ambiguousRows:0};
    for(const rows of trials.values()){
      if(rows.length!==1){
        counts.ambiguousRows+=rows.length;
        for(const row of rows)findings.push({code:'DUPLICATE_TRIAL',index:row.index});
      }else{
        counts[rows[0].outcome]++;
      }
    }
    const scored=counts.passed+counts.failed;
    const status=scored===0?(counts.unscored?'UNSCORED':'AMBIGUOUS_ONLY'):
      scored===1?'SINGLE_SCORED_RUN':counts.passed===0?'ALL_FAILED':
        counts.failed===0?'ALL_PASSED':'MIXED';
    summaries.push({index,status,counts});
  }
  return {groups:summaries,findings};
}
