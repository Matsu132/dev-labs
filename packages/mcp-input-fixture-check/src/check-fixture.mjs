const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const has=(value,key)=>Object.hasOwn(value,key);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const shortText=(value,limit)=>typeof value==='string'&&value.length>0&&value.length<=limit;
const scalarTypes=new Set(['string','number','integer','boolean']);

const credentialSignals=[
 ['REQUESTS_PASSWORD',/\b(?:password|passphrase)\b/],
 ['REQUESTS_API_KEY',/\b(?:api key|apikey)\b/],
 ['REQUESTS_TOKEN',/\btoken\b/],
 ['REQUESTS_PAYMENT_CREDENTIAL',/\b(?:payment credentials?|payment card|credit card|debit card|card number|cvv|cvc)\b/],
];

function label(value){
 return value.replace(/([A-Z])([A-Z][a-z])/g,'$1 $2')
  .replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ');
}

function readShape(value){
 if(!record(value)||!keys(value,['type','properties','required'])||value.type!=='object'||
    !record(value.properties)||!Array.isArray(value.required))return;
 const fields=Object.entries(value.properties);
 if(fields.length<1||fields.length>32||value.required.length>32)return;
 const required=new Set(value.required);
 if(required.size!==value.required.length||
    !value.required.every(name=>shortText(name,80)&&has(value.properties,name)))return;
 for(const [name,field] of fields){
  if(!shortText(name,80)||!record(field)||!keys(field,['type','description','title'])||
     !scalarTypes.has(field.type))return;
  for(const key of ['description','title']){
   if(has(field,key)&&(typeof field[key]!=='string'||field[key].length>512))return;
  }
 }
 return {fields,required};
}

function readRound(value){
 if(!record(value)||!keys(value,['requestId','previousRequestId','schema','retry'])||
    !shortText(value.requestId,128)||(has(value,'previousRequestId')&&!shortText(value.previousRequestId,128))||
    !record(value.retry)||!keys(value.retry,['requestId','answers'])||
    !shortText(value.retry.requestId,128)||!record(value.retry.answers)||
    Object.keys(value.retry.answers).length>32||
    !Object.keys(value.retry.answers).every(name=>shortText(name,80)))return;
 return readShape(value.schema);
}

const typeMatches=(type,value)=>type==='integer'?Number.isSafeInteger(value):
 type==='number'?Number.isFinite(value):typeof value===type;

/** Verify one local, explicitly normalized fixture; never record text or answer values. */
export function checkFixture(value){
 if(!record(value)||!keys(value,['rounds'])||!Array.isArray(value.rounds)||
    value.rounds.length===0||value.rounds.length>16)return {exit:2,findings:[{code:'INVALID_FIXTURE'}]};
 const findings=[];
 const seen=new Set();
 let previous;
 for(const [round,entry] of value.rounds.entries()){
  const shape=readRound(entry);
  if(!shape)return {exit:2,findings:[{code:'INVALID_ROUND',round}]};
  if(seen.has(entry.requestId))findings.push({code:'DUPLICATE_REQUEST_ID',round});
  seen.add(entry.requestId);
  if(entry.previousRequestId!==previous)findings.push({code:'PREVIOUS_REQUEST_MISMATCH',round});
  if(entry.retry.requestId!==entry.requestId)findings.push({code:'RETRY_REQUEST_MISMATCH',round});
  previous=entry.requestId;

  const answers=entry.retry.answers;
  for(const [answer,name] of Object.keys(answers).entries()){
   if(!has(entry.schema.properties,name))findings.push({code:'UNEXPECTED_ANSWER',round,answer});
  }
  for(const [field,[name,schema]] of shape.fields.entries()){
   const effectiveLabels=[name,schema.title??'',schema.description??''].map(label);
   let asksForCredential=false;
   for(const [code,pattern] of credentialSignals){
    if(effectiveLabels.some(item=>pattern.test(item))){
     findings.push({code,round,field});
     asksForCredential=true;
    }
   }
   if(!has(answers,name)){
    if(shape.required.has(name))findings.push({code:'MISSING_REQUIRED_ANSWER',round,field});
   }else if(!asksForCredential&&!typeMatches(schema.type,answers[name])){
    findings.push({code:'ANSWER_TYPE_MISMATCH',round,field});
   }
  }
 }
 return {exit:findings.length?1:0,findings};
}
