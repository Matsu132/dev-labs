export function total(counts) {
 if(counts.some(count=>count===undefined)) return {state:'MISSING_COUNT'};
 if(counts.some(count=>!Number.isSafeInteger(count)||count<0)) return {state:'INVALID_COUNT'};
 let sum=0;
 for(const count of counts) {
  if(count>Number.MAX_SAFE_INTEGER-sum) return {state:'TOTAL_OUT_OF_RANGE'};
  sum+=count;
 }
 return {state:'TOTAL',count:sum};
}
