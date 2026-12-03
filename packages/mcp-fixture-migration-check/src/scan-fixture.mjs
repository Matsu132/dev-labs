const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const has=(value,key)=>Object.hasOwn(value,key);
const text=value=>typeof value==='string'&&value.length>0;

function catalog(value,findings){
 const anchors=['capabilities','transport','tools','resources','resourceTemplates','prompts'];
 if(!anchors.some(key=>has(value,key)))return false;
 if(has(value,'capabilities')){
  const capabilities=value.capabilities;
  if(!record(capabilities))return false;
  for(const [key,code] of [
   ['sampling','DEPRECATED_SAMPLING'],['roots','DEPRECATED_ROOTS'],['logging','DEPRECATED_LOGGING'],
  ]){
   if(has(capabilities,key)){
    if(!record(capabilities[key]))return false;
    findings.add(code);
   }
  }
 }
 if(has(value,'transport')){
  if(!text(value.transport))return false;
  if(value.transport==='sse'||value.transport==='http+sse')findings.add('DEPRECATED_HTTP_SSE');
 }
 return anchors.slice(2).every(key=>!has(value,key)||Array.isArray(value[key]));
}

function trace(value,findings){
 if(!has(value,'messages')||!Array.isArray(value.messages)||value.messages.length>1000)return false;
 for(const message of value.messages){
  if(!record(message)||!['method','headers','result','error'].some(key=>has(message,key)))return false;
  if(has(message,'method')){
   if(!text(message.method))return false;
   if(message.method==='initialize'||message.method==='notifications/initialized'){
    findings.add('REMOVED_INITIALIZE_HANDSHAKE');
   }
   if(message.method==='logging/setLevel'||message.method==='notifications/message'){
    findings.add('DEPRECATED_LOGGING');
   }
  }
  if(has(message,'headers')){
   if(!record(message.headers))return false;
   const names=Object.keys(message.headers);
   if(names.length>64)return false;
   if(names.some(name=>name.toLowerCase()==='mcp-session-id')){
    findings.add('REMOVED_SESSION_HEADER');
   }
  }
 }
 return true;
}

function auth(value,findings){
 if(!['issuer','client_id_metadata_document_supported','registration_endpoint'].some(key=>has(value,key)))return false;
 if(has(value,'issuer')&&!text(value.issuer))return false;
 if(has(value,'client_id_metadata_document_supported')&&typeof value.client_id_metadata_document_supported!=='boolean')return false;
 if(has(value,'registration_endpoint')){
  if(!text(value.registration_endpoint))return false;
  findings.add('DEPRECATED_DYNAMIC_CLIENT_REGISTRATION');
 }
 return true;
}

const scanners={catalog,trace,auth};

/** Returns fixed codes for one explicit saved fixture; undefined means invalid shape. */
export function scanFixture(kind,value){
 if(!Object.hasOwn(scanners,kind)||!record(value))return;
 const findings=new Set();
 if(!scanners[kind](value,findings))return;
 return [...findings].sort();
}
