const legacy='2025-11-25', modern='2026-07-28';
const supportedLegacy=new Set(['2025-03-26','2025-06-18',legacy]);
const session='mcp-session-id', version='mcp-protocol-version', cursor='last-event-id';
const headers=new Map([[session,'Mcp-Session-Id'],[version,'Mcp-Protocol-Version'],[cursor,'Last-Event-ID']]);
const rowKeys=new Set(['method','path','status','initialize','negotiatedVersion','requestHeaders','responseHeaders','stream','events']);
const rootKeys=new Set(['revision','eventIds','records']);
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const ascii=value=>typeof value==='string'&&/^[\x21-\x7e]{1,256}$/u.test(value);
const opaque=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!/[\u0000-\u001f\u007f]/u.test(value);
const decimal=value=>/^(?:0|[1-9]\d{0,63})$/u.test(value);
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/u.test(value);
const successful=status=>status>=200&&status<300;
const keysValid=(value,keys)=>record(value)&&Object.keys(value).every(key=>keys.has(key));
const invalid=()=>{throw Error('Invalid synthetic fixture');};

function readHeaders(value,request){
  const result=new Map();
  if(value===undefined)return result;
  if(!record(value))invalid();
  for(const [name,content] of Object.entries(value)){
    const key=name.toLowerCase();
    if(!headers.has(key)||(!request&&key!==session)||result.has(key))invalid();
    if(!(key===session?ascii(content):key===version?date(content):opaque(content)))invalid();
    result.set(key,content);
  }
  return result;
}

function normalize(fixture){
  if(!keysValid(fixture,rootKeys)||![legacy,modern].includes(fixture.revision)||
     !Array.isArray(fixture.records)||fixture.records.length>2000)invalid();
  const numeric=fixture.eventIds==='numeric';
  if(fixture.eventIds!==undefined&&!['opaque','numeric'].includes(fixture.eventIds))invalid();
  if(numeric&&fixture.revision!==legacy)invalid();
  let eventCount=0,endpoint;
  const rows=fixture.records.map((row,index)=>{
    if(!keysValid(row,rowKeys)||!['POST','GET','DELETE'].includes(row.method)||
       !Number.isInteger(row.status)||row.status<100||row.status>599||
       !ascii(row.path)||!row.path.startsWith('/')||row.path.startsWith('//')||/[\\?#]/u.test(row.path)||
       (endpoint!==undefined&&endpoint!==row.path))invalid();
    endpoint=row.path;
    if(row.initialize!==undefined&&row.initialize!==true)invalid();
    if(row.initialize&&(index!==0||row.method!=='POST'))invalid();
    if(row.negotiatedVersion!==undefined&&(!row.initialize||!successful(row.status)||!supportedLegacy.has(row.negotiatedVersion)))invalid();
    if(row.initialize&&fixture.revision===legacy&&successful(row.status)&&row.negotiatedVersion===undefined)invalid();
    const request=readHeaders(row.requestHeaders,true);
    const response=readHeaders(row.responseHeaders,false);
    const events=row.events===undefined?[]:row.events;
    if(!Array.isArray(events)||eventCount+events.length>10000||events.some(id=>!opaque(id)||(numeric&&!decimal(id))))invalid();
    eventCount+=events.length;
    if(row.stream!==undefined&&!ascii(row.stream))invalid();
    if(events.length&&(!row.stream||!successful(row.status)||row.method==='DELETE'))invalid();
    return {...row,request,response,events};
  });
  return {numeric,revision:fixture.revision,rows};
}

export function validate(fixture){
  const {numeric,revision,rows}=normalize(fixture);
  const findings=[],seen=new Map(),highWater=new Map();
  let assigned,terminated=false,expectedVersion;
  const add=(code,record,key,event)=>findings.push({code,record,...(key&&{header:headers.get(key)}),...(event!==undefined&&{event})});
  for(const [index,row] of rows.entries()){
    const s=row.request.get(session),provided=row.request.get(version),last=row.request.get(cursor);
    const responseSession=row.response.get(session);
    if(revision===modern){
      if(row.initialize)add('LEGACY_INITIALIZE',index);
      if(row.method!=='POST')add('MODERN_METHOD',index);
      if(s!==undefined||responseSession!==undefined)add('SESSION_NOT_SUPPORTED',index,session);
      if(last!==undefined)add('RESUMPTION_NOT_SUPPORTED',index,cursor);
      if(row.method==='POST'){
        if(provided===undefined)add('MISSING_PROTOCOL_VERSION',index,version);
        else if(provided!==modern)add('VERSION_FOR_REVISION',index,version);
      }
      continue; // 2026-07-28 no longer defines resumable SSE event ID semantics.
    }
    let belongs=true;
    if(row.initialize){
      if(s!==undefined)add('SESSION_ON_INITIALIZE',index,session);
      if(successful(row.status)){
        assigned=responseSession;
        expectedVersion=row.negotiatedVersion;
      }
    }else{
      if(terminated){
        add('REQUEST_AFTER_TERMINATION',index,session);
        belongs=false;
      }
      if(assigned!==undefined&&s===undefined){
        add('MISSING_SESSION_ID',index,session);
        belongs=false;
      }else if(s!==assigned){
        add(assigned===undefined?'UNASSIGNED_SESSION_ID':'SESSION_ID_MISMATCH',index,session);
        belongs=false;
      }
      if(!provided)add('MISSING_PROTOCOL_VERSION',index,version);
      else if(expectedVersion!==undefined&&provided!==expectedVersion)add('PROTOCOL_VERSION_CHANGED',index,version);
      else if(expectedVersion===undefined){
        if(!supportedLegacy.has(provided))add('VERSION_FOR_REVISION',index,version);
        else if(belongs)expectedVersion=provided;
      }
    }
    if(responseSession!==undefined&&(!row.initialize||!successful(row.status))&&responseSession!==assigned){
      add('UNEXPECTED_SESSION_ASSIGNMENT',index,session);
    }
    if(!belongs)continue;
    if(last!==undefined){
      if(row.method!=='GET')add('RESUME_REQUIRES_GET',index,cursor);
      else if(!seen.has(last))add('UNKNOWN_LAST_EVENT_ID',index,cursor);
      else if(row.stream&&row.stream!==seen.get(last))add('LAST_EVENT_STREAM_MISMATCH',index,cursor);
    }
    for(const [event,id] of row.events.entries()){
      if(seen.has(id))add('DUPLICATE_EVENT_ID',index,undefined,event);
      else seen.set(id,row.stream);
      if(numeric){
        const number=BigInt(id),max=highWater.get(row.stream);
        if(max!==undefined&&number<max)add('DECREASING_EVENT_ID',index,undefined,event);
        else highWater.set(row.stream,number);
      }
    }
    if(assigned!==undefined&&row.method==='DELETE'&&successful(row.status))terminated=true;
  }
  return {mode:assigned===undefined?'stateless':'session',findings};
}
