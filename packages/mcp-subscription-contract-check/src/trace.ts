type TraceCode=
 | 'INVALID_TRACE'
 | 'INVALID_FRAME'
 | 'MISSING_ACKNOWLEDGMENT'
 | 'LATE_ACKNOWLEDGMENT'
 | 'DUPLICATE_ACKNOWLEDGMENT'
 | 'MISSING_CORRELATION'
 | 'WRONG_CORRELATION'
 | 'INVALID_EVENT_FILTERS'
 | 'INVALID_EVENT'
 | 'UNSUPPORTED_EVENT_TYPE'
 | 'EVENT_NOT_REQUESTED'
 | 'EVENT_NOT_HONORED';
export type TraceFinding={code:TraceCode;row:number|null};

const record=(value:unknown):value is Record<string,unknown>=>
 typeof value==='object'&&value!==null&&!Array.isArray(value);
const requestId=(value:unknown):value is string|number=>
 typeof value==='string'||(typeof value==='number'&&Number.isSafeInteger(value));

const coreEvents=['toolsListChanged','promptsListChanged','resourcesListChanged'] as const;
type CoreEvent=typeof coreEvents[number];
type EventFilter={core:Set<CoreEvent>;resources:Set<string>};
const coreEvent=(value:string):value is CoreEvent=>
 coreEvents.some(kind=>kind===value);
function readFilter(value:unknown):EventFilter|undefined {
 if(!record(value))return;
 const core=new Set<CoreEvent>(),resources=new Set<string>();
 for(const [key,setting] of Object.entries(value)){
  if(coreEvent(key)){
   if(typeof setting!=='boolean')return;
   if(setting)core.add(key);
  }else if(key==='resourceSubscriptions'){
   if(!Array.isArray(setting))return;
   for(const uri of setting as unknown[]){
    if(typeof uri!=='string'||!uri)return;
    resources.add(uri);
   }
  }else return;
 }
 return {core,resources};
}

function checkEvent(frame:Record<string,unknown>,requested:EventFilter,honored:EventFilter):TraceCode|undefined {
 const type=frame.eventType;
 if(typeof type!=='string'||!type)return 'INVALID_EVENT';
 if(type==='resourceUpdated'){
  const uri=frame.uri;
  if(typeof uri!=='string'||!uri)return 'INVALID_EVENT';
  if(!requested.resources.has(uri))return 'EVENT_NOT_REQUESTED';
  if(!honored.resources.has(uri))return 'EVENT_NOT_HONORED';
 }else{
  if(!coreEvent(type))return 'UNSUPPORTED_EVENT_TYPE';
  if(!requested.core.has(type))return 'EVENT_NOT_REQUESTED';
  if(!honored.core.has(type))return 'EVENT_NOT_HONORED';
 }
}

/** Validate an isolated, normalized trace without producing or replaying events. */
export function checkSubscriptionTrace(input:unknown, checkEvents=false):TraceFinding[] {
 if(!record(input)||!requestId(input.requestId)||!Array.isArray(input.rows)){
  return [{code:'INVALID_TRACE',row:null}];
 }
 const requested=checkEvents?readFilter(input.requested):undefined;
 const honored=checkEvents?readFilter(input.honored):undefined;
 if(checkEvents&&(!requested||!honored))return [{code:'INVALID_EVENT_FILTERS',row:null}];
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
  if(frame.kind==='event'&&requested&&honored){
   const code=checkEvent(frame,requested,honored);
   if(code)findings.push({code,row});
  }
 }
 if(!acknowledged)findings.push({code:'MISSING_ACKNOWLEDGMENT',row:null});
 return findings;
}
