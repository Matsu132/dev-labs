const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const namePattern=/^[A-Za-z0-9_.-]{1,128}$/u;
const maxRows=1000,maxParameters=128;
const own=(value,key)=>Object.hasOwn(value,key)?value[key]:undefined;
const validName=value=>typeof value==='string'&&namePattern.test(value);
function requiredSet(value){
  if(!Array.isArray(value)||value.length>maxParameters)throw Error('Invalid parameter list');
  const set=new Set();
  for(const key of value){
    if(typeof key!=='string'||key.length>256||set.has(key))throw Error('Invalid parameter name');
    set.add(key);
  }
  return set;
}
export function readCatalog(catalog){
  const tools=isObject(catalog)&&own(catalog,'tools');
  if(!Array.isArray(tools)||tools.length>maxRows||own(catalog,'nextCursor')!==undefined){
    throw Error('Expected a complete, bounded saved tools list');
  }
  const result=new Map();
  for(const item of tools){
    const tool=isObject(item)&&own(item,'name');
    const schema=isObject(item)&&own(item,'inputSchema');
    if(!validName(tool)||!isObject(schema)||result.has(tool))throw Error('Invalid catalog row');
    const required=own(schema,'required');
    result.set(tool,requiredSet(required===undefined?[]:required));
  }
  return result;
}
export function readWrappers(listing){
  const rows=isObject(listing)&&own(listing,'wrappers');
  if(!Array.isArray(rows)||rows.length>maxRows)throw Error('Invalid wrapper listing');
  return rows.map(item=>{
    const tool=isObject(item)&&own(item,'tool');
    if(!validName(tool))throw Error('Invalid wrapper row');
    return {tool,required:requiredSet(own(item,'required'))};
  });
}
export function checkParity(catalog,wrappers){
  const seen=new Set(),repeated=new Set(),findings=[];
  const add=(code,tool)=>findings.push({code,tool});
  for(const {tool,required} of wrappers){
    if(seen.has(tool)&&!repeated.has(tool)){
      add('DUPLICATE_WRAPPER',tool);
      repeated.add(tool);
    }
    seen.add(tool);
    const expected=catalog.get(tool);
    if(!expected){
      add('UNKNOWN_FORWARDED_TOOL',tool);
      continue;
    }
    if([...expected].some(key=>!required.has(key)))add('WRAPPER_MISSING_REQUIRED',tool);
    if([...required].some(key=>!expected.has(key)))add('WRAPPER_ADDS_REQUIRED',tool);
  }
  for(const tool of catalog.keys())if(!seen.has(tool))add('MISSING_WRAPPER',tool);
  return findings;
}
