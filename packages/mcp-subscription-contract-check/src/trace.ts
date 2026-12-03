type TraceCode=
 | 'INVALID_TRACE'
 | 'INVALID_FRAME'
 | 'MISSING_ACKNOWLEDGMENT'
 | 'LATE_ACKNOWLEDGMENT'
 | 'DUPLICATE_ACKNOWLEDGMENT'
 | 'MISSING_CORRELATION'
 | 'WRONG_CORRELATION'
 | 'UNKNOWN_SUBSCRIPTION_ID'
 | 'EVENT_BEFORE_ACKNOWLEDGMENT'
 | 'COMPLETION_BEFORE_ACKNOWLEDGMENT'
 | 'TRANSPORT_INTERRUPTED'
 | 'CAPTURE_ENDED'
 | 'MISSING_TERMINAL_MARKER'
 | 'DUPLICATE_TERMINAL_MARKER'
 | 'ROW_AFTER_TERMINAL_MARKER'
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

const maxInterleavedIds=32;
const maxBoundedTraceRows=2048;
const boundedTraceId=(value:unknown):value is string|number=>
 requestId(value)&&(typeof value!=='string'||value.length<=128);

/** Check ordering per declared ID in a bounded, normalized offline trace. */
export function checkInterleavedSubscriptionTrace(input:unknown):TraceFinding[] {
 if(!record(input)||!Array.isArray(input.requestIds)||input.requestIds.length<1||
    input.requestIds.length>maxInterleavedIds||!Array.isArray(input.rows)||
    input.rows.length>maxBoundedTraceRows)return [{code:'INVALID_TRACE',row:null}];

 const subscriptions=new Map<string|number,boolean>();
 for(const id of input.requestIds as unknown[]){
  if(!boundedTraceId(id)||subscriptions.has(id))return [{code:'INVALID_TRACE',row:null}];
  subscriptions.set(id,false);
 }

 const rows:unknown[]=input.rows;
 const findings:TraceFinding[]=[];
 for(const [row,frame] of rows.entries()){
  if(!record(frame)||(frame.kind!=='acknowledgment'&&frame.kind!=='event')){
   findings.push({code:'INVALID_FRAME',row});
   continue;
  }
  if(!Object.hasOwn(frame,'subscriptionId')){
   findings.push({code:'MISSING_CORRELATION',row});
   continue;
  }
  if(!boundedTraceId(frame.subscriptionId)){
   findings.push({code:'INVALID_FRAME',row});
   continue;
  }
  const acknowledged=subscriptions.get(frame.subscriptionId);
  if(acknowledged===undefined){
   findings.push({code:'UNKNOWN_SUBSCRIPTION_ID',row});
   continue;
  }
  if(frame.kind==='acknowledgment'){
   if(acknowledged)findings.push({code:'DUPLICATE_ACKNOWLEDGMENT',row});
   else subscriptions.set(frame.subscriptionId,true);
  }else if(!acknowledged)findings.push({code:'EVENT_BEFORE_ACKNOWLEDGMENT',row});
 }
 if([...subscriptions.values()].includes(false))findings.push({code:'MISSING_ACKNOWLEDGMENT',row:null});
 return findings;
}

/** Check normalized termination evidence for a single isolated saved subscription. */
export function checkSubscriptionLifecycle(input:unknown):TraceFinding[] {
 if(!record(input)||!boundedTraceId(input.requestId)||!Array.isArray(input.rows)||
    input.rows.length>maxBoundedTraceRows)return [{code:'INVALID_TRACE',row:null}];

 const rows:unknown[]=input.rows;
 const expected=input.requestId;
 const findings:TraceFinding[]=[];
 let acknowledged=false;
 let terminal=false;
 for(const [row,frame] of rows.entries()){
  if(!record(frame)){
   findings.push({code:'INVALID_FRAME',row});
   continue;
  }
  const kind=frame.kind;
  const isTransportEnd=kind==='transport-interrupted'||kind==='capture-ended';
  const isTerminal=kind==='completion'||isTransportEnd;
  if(kind!=='acknowledgment'&&kind!=='event'&&!isTerminal){
   findings.push({code:'INVALID_FRAME',row});
   continue;
  }
  if(terminal){
   findings.push({code:isTerminal?'DUPLICATE_TERMINAL_MARKER':'ROW_AFTER_TERMINAL_MARKER',row});
   continue;
  }
  if(isTransportEnd){
   if(Object.hasOwn(frame,'subscriptionId')){
    findings.push({code:'INVALID_FRAME',row});
    continue;
   }
   findings.push({code:kind==='transport-interrupted'?'TRANSPORT_INTERRUPTED':'CAPTURE_ENDED',row});
   terminal=true;
   continue;
  }
  if(!Object.hasOwn(frame,'subscriptionId')){
   findings.push({code:'MISSING_CORRELATION',row});
   continue;
  }
  if(!boundedTraceId(frame.subscriptionId)){
   findings.push({code:'INVALID_FRAME',row});
   continue;
  }
  if(frame.subscriptionId!==expected){
   findings.push({code:'WRONG_CORRELATION',row});
   continue;
  }
  if(kind==='completion'){
   if(!acknowledged)findings.push({code:'COMPLETION_BEFORE_ACKNOWLEDGMENT',row});
   terminal=true;
  }else if(kind==='acknowledgment'){
   if(acknowledged)findings.push({code:'DUPLICATE_ACKNOWLEDGMENT',row});
   else if(row!==0)findings.push({code:'LATE_ACKNOWLEDGMENT',row});
   acknowledged=true;
  }else if(!acknowledged)findings.push({code:'EVENT_BEFORE_ACKNOWLEDGMENT',row});
 }
 if(!acknowledged)findings.push({code:'MISSING_ACKNOWLEDGMENT',row:null});
 if(!terminal)findings.push({code:'MISSING_TERMINAL_MARKER',row:null});
 return findings;
}

const subscriptionIdKey='io.modelcontextprotocol/subscriptionId';
const wireEventTypes=new Map<string,CoreEvent|'resourceUpdated'>([
 ['notifications/tools/list_changed','toolsListChanged'],
 ['notifications/prompts/list_changed','promptsListChanged'],
 ['notifications/resources/list_changed','resourcesListChanged'],
 ['notifications/resources/updated','resourceUpdated'],
]);

/** Check a saved, already isolated request and its ordered notification objects. */
export function checkSavedSubscriptionNotifications(input:unknown):TraceFinding[] {
 if(!record(input)||!record(input.request)||!Array.isArray(input.notifications)){
  return [{code:'INVALID_TRACE',row:null}];
 }
 const {request}=input;
 if(request.jsonrpc!=='2.0'||request.method!=='subscriptions/listen'||!requestId(request.id)||
    !record(request.params)||Object.hasOwn(request,'result')||Object.hasOwn(request,'error')){
  return [{code:'INVALID_TRACE',row:null}];
 }
 const requested=request.params.notifications;
 if(!readFilter(requested))return [{code:'INVALID_EVENT_FILTERS',row:null}];

 const notifications:unknown[]=input.notifications;
 const rows:Record<string,unknown>[]=[];
 const malformed:TraceFinding[]=[];
 let honored:unknown;
 for(const [row,frame] of notifications.entries()){
  if(!record(frame)||frame.jsonrpc!=='2.0'||typeof frame.method!=='string'||!record(frame.params)||
     ['id','result','error'].some(key=>Object.hasOwn(frame,key))){
   malformed.push({code:'INVALID_FRAME',row});
   continue;
  }
  const meta=frame.params._meta;
  if(meta!==undefined&&!record(meta)){
   malformed.push({code:'INVALID_FRAME',row});
   continue;
  }
  const correlation=meta&&Object.hasOwn(meta,subscriptionIdKey)?{subscriptionId:meta[subscriptionIdKey]}:{};
  if(frame.method==='notifications/subscriptions/acknowledged'){
   if(!readFilter(frame.params.notifications)){
    malformed.push({code:'INVALID_EVENT_FILTERS',row});
    continue;
   }
   if(honored===undefined)honored=frame.params.notifications;
   rows.push({kind:'acknowledgment',...correlation});
   continue;
  }
  const eventType=wireEventTypes.get(frame.method);
  if(eventType===undefined){
   malformed.push({code:'UNSUPPORTED_EVENT_TYPE',row});
   continue;
  }
  rows.push({kind:'event',eventType,...correlation,...(eventType==='resourceUpdated'?{uri:frame.params.uri}:{})});
 }
 // A structurally invalid capture cannot be safely normalized or reindexed.
 if(malformed.length)return malformed;
 return checkSubscriptionTrace({requestId:request.id,requested,honored:honored??{},rows},true);
}
