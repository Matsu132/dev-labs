export function coverage(head, rows) {
 return ['build','typecheck','cli-test'].map(stage=>{
  const named=rows.filter(x=>x.stage===stage);
  const exact=named.filter(x=>x.head_sha===head);
  if(exact.length>1) return {stage,status:'AMBIGUOUS'};
  if(exact.length===0) return {stage,status:named.length?'NO_EXACT_HEAD':'UNRECORDED'};
  return {stage,status:exact[0].conclusion==='success'?'PASSED':exact[0].conclusion==='failure'?'FAILED':'UNCONFIRMED'};
 });
}
