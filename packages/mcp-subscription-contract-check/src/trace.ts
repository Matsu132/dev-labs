type TraceCode=
 | 'INVALID_TRACE'
 | 'INVALID_FRAME'
 | 'MISSING_ACKNOWLEDGMENT'
 | 'LATE_ACKNOWLEDGMENT'
 | 'DUPLICATE_ACKNOWLEDGMENT'
 | 'MISSING_CORRELATION'
 | 'WRONG_CORRELATION';
export type TraceFinding={code:TraceCode;row:number|null};

const record=(value:unknown):value is Record<string,unknown>=>
 typeof value==='object'&&value!==null&&!Array.isArray(value);
const requestId=(value:unknown):value is string|number=>
 typeof value==='string'||(typeof value==='number'&&Number.isSafeInteger(value));

/** Validate only the order and identity of an already isolated, normalized trace. */
export function checkSubscriptionTrace(input:unknown):TraceFinding[] {
 if(!record(input)||!requestId(input.requestId)||!Array.isArray(input.rows)){
  return [{code:'INVALID_TRACE',row:null}];
 }
 const expected=input.requestId;
 const rows:unknown[]=input.rows;
 const findings:TraceFinding[]=[];
 let acknowledged=false;
 for(const [row,frame] of rows.entries()){
  if(!record(frame)||(frame.kind!=='acknowledgment'&&frame.kind!=='event')){
   findings.push({code:'INVALID_FRAME',row});
   continue;
  }
  if(frame.kind==='acknowledgment'){
   if(acknowledged)findings.push({code:'DUPLICATE_ACKNOWLEDGMENT',row});
   else if(row!==0)findings.push({code:'LATE_ACKNOWLEDGMENT',row});
   acknowledged=true;
  }
  if(!Object.hasOwn(frame,'subscriptionId'))findings.push({code:'MISSING_CORRELATION',row});
  else if(!requestId(frame.subscriptionId))findings.push({code:'INVALID_FRAME',row});
  else if(frame.subscriptionId!==expected)findings.push({code:'WRONG_CORRELATION',row});
 }
 if(!acknowledged)findings.push({code:'MISSING_ACKNOWLEDGMENT',row:null});
 return findings;
}
