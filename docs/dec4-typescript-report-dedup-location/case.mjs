export function prioritize(findings) {
 const known=new Set();const summary={unique:0,duplicate:0,ambiguous:0};
 for(const {scope,code,position} of findings) {
  if(typeof scope!=='string'||typeof code!=='string'||!Number.isSafeInteger(position)||position<0){summary.ambiguous++;continue;}
  const key=JSON.stringify([scope,code,position]);
  if(known.has(key)) summary.duplicate++;
  else {known.add(key);summary.unique++;}
 }
 return summary;
}
