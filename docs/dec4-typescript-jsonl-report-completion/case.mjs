export function classify(rows) {
 let count=0; let expected;
 for(const row of rows) {
  if(expected!==undefined) return 'ROW_AFTER_COMPLETION';
  if(row?.kind==='finding') count++;
  else if(row?.kind==='complete'&&Number.isSafeInteger(row.count)&&row.count>=0) expected=row.count;
  else return 'INVALID_ROW';
 }
 if(expected===undefined) return 'INCOMPLETE';
 return expected===count?'COMPLETE':'COUNT_MISMATCH';
}
