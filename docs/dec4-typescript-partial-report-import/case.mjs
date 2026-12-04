export async function collect(records) {
 const settled=await Promise.allSettled(records);
 return settled.map((entry,index)=>entry.status==='fulfilled'
  ? {index,status:'available',count:entry.value.count}
  : {index,status:'unavailable'});
}
