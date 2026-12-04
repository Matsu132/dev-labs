const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const has=(v,k)=>Object.hasOwn(v,k);
const name=v=>typeof v==='string'&&v.trim()!=='';
const types=new Set(['string','number','integer','boolean','object','array','null']);
const keys=new Set(['type','required','properties','additionalProperties','enum']);
const safeLabel=v=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,80}$/.test(v);
function matches(v,t){
  if(t==='null')return v===null;
  if(t==='object')return record(v);
  if(t==='array')return Array.isArray(v);
  if(t==='integer')return Number.isInteger(v);
  if(t==='number')return Number.isFinite(v);
  return typeof v===t;
}
function supported(s,depth){
  if(depth>16||!record(s)||Object.keys(s).some(k=>!keys.has(k)))return false;
  if(has(s,'type')){
    const list=Array.isArray(s.type)?s.type:[s.type];
    if(!list.length||new Set(list).size!==list.length||list.some(t=>!types.has(t)))return false;
  }
  if(has(s,'enum')&&(!Array.isArray(s.enum)||!s.enum.length||s.enum.length>64))return false;
  if(has(s,'required')&&(!Array.isArray(s.required)||s.required.some(v=>typeof v!=='string')||new Set(s.required).size!==s.required.length))return false;
  if(has(s,'additionalProperties')&&typeof s.additionalProperties!=='boolean')return false;
  return !has(s,'properties')||(record(s.properties)&&Object.values(s.properties).every(p=>supported(p,depth+1)));
}
export function checkCalls(catalog,calls,{showIdentifiers=false}={}){
  const findings=[];
  const add=(code,severity,path,tool,argument)=>findings.push({code,severity,path,
    ...(showIdentifiers&&safeLabel(tool)?{tool}:{}),...(showIdentifiers&&safeLabel(argument)?{argument}:{})});
  let budget=200000;
  const spend=()=>{if(--budget<0||findings.length>=1000)throw new RangeError('WORK_LIMIT');};
  function equal(a,b,depth=0){
    spend();
    if(depth>32)throw new RangeError('WORK_LIMIT');
    if(a===b)return true; // Includes equal numeric zero spellings.
    if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const left=Object.keys(a),right=Object.keys(b);
    return left.length===right.length&&left.every(k=>has(b,k)&&equal(a[k],b[k],depth+1));
  }
  const index=new Map();
  if(!record(catalog)||!Array.isArray(catalog.tools)||catalog.tools.length>500)add('CATALOG_SHAPE','error','/catalog/tools');
  else for(const [i,tool] of catalog.tools.entries()){
    if(!record(tool)||!name(tool.name)){add('TOOL_DECLARATION','error','/catalog/tools/'+i);continue;}
    if(index.has(tool.name)){add('DUPLICATE_TOOL','error','/catalog/tools/'+i,tool.name);continue;}
    const s=tool.inputSchema;
    const ok=record(s)&&s.type==='object'&&supported(s,0);
    index.set(tool.name,{s,ok});
    if(!ok)add('UNSUPPORTED_SCHEMA','error','/catalog/tools/'+i+'/inputSchema',tool.name);
  }
  if(!Array.isArray(calls)||calls.length>500)add('CALLS_SHAPE','error','/calls');
  if(findings.some(f=>['CATALOG_SHAPE','TOOL_DECLARATION','DUPLICATE_TOOL','CALLS_SHAPE'].includes(f.code)))return findings;
  function validate(s,value,path,tool,argument){
    spend();
    if(has(s,'type')&&!(Array.isArray(s.type)?s.type:[s.type]).some(t=>matches(value,t))){
      add('ARGUMENT_TYPE','error',path,tool,argument);return;
    }
    if(has(s,'enum')&&!s.enum.some(v=>equal(v,value)))add('ARGUMENT_ENUM','error',path,tool,argument);
    if(!record(value))return;
    for(const [i,key] of (s.required??[]).entries()){
      spend();
      if(!has(value,key))add('REQUIRED_ARGUMENT','error',path+'/required/'+i,tool,key);
    }
    const properties=s.properties??{};
    for(const [i,[key,v]] of Object.entries(value).entries()){
      spend();
      const next=path+'/properties/'+i;
      if(has(properties,key))validate(properties[key],v,next,tool,key);
      else if(s.additionalProperties===false)add('UNKNOWN_ARGUMENT_FORBIDDEN','error',next,tool,key);
      else if(argument===undefined||has(s,'properties')||has(s,'additionalProperties'))add('UNKNOWN_ARGUMENT_ALLOWED','warning',next,tool,key);
    }
  }
  try{
    for(const [i,call] of calls.entries()){
      spend();
      const path='/calls/'+i;
      if(!record(call)||!name(call.name)||!record(call.arguments)){add('CALL_SHAPE','error',path);continue;}
      const tool=index.get(call.name);
      if(!tool){add('UNKNOWN_TOOL','error',path+'/name',call.name);continue;}
      if(tool.ok)validate(tool.s,call.arguments,path+'/arguments',call.name);
    }
  }catch(error){
    if(!(error instanceof RangeError)||error.message!=='WORK_LIMIT')throw error;
    return [{code:'WORK_LIMIT',severity:'error',path:'/calls'}];
  }
  return findings;
}
