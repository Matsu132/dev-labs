type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const flags=[['toolsListChanged','tools'],['promptsListChanged','prompts'],['resourcesListChanged','resources']] as const;
export type Finding={severity:'error'|'warning';code:string;field?:string};
export function checkSubscription(input:unknown):Finding[]{
  if(!obj(input)||!obj(input.capabilities)||!obj(input.requested)||!obj(input.honored)) return [{severity:'error',code:'INVALID_FIXTURE'}];
  const {capabilities,requested,honored}=input;
  const out:Finding[]=[];
  for(const [key,cap] of flags){
    const c=capabilities[cap];
    if((c!==undefined&&!obj(c))||(obj(c)&&c.listChanged!==undefined&&typeof c.listChanged!=='boolean')||[requested,honored].some(f=>Object.hasOwn(f,key)&&typeof f[key]!=='boolean')) return [{severity:'error',code:'INVALID_FIXTURE'}];
    if(honored[key]===true&&(requested[key]!==true||!obj(c)||c.listChanged!==true)) out.push({severity:'error',code:'UNSUPPORTED_GRANT',field:key});
    else if(requested[key]===true&&honored[key]!==true) out.push({severity:'warning',code:'REQUEST_NOT_GRANTED',field:key});
  }
  const valid=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&x.length>0);
  const req=requested.resourceSubscriptions??[],grant=honored.resourceSubscriptions??[];
  if(!valid(req)||!valid(grant)||[requested,honored].some(f=>Object.hasOwn(f,'resourceSubscriptions')&&!valid(f.resourceSubscriptions))) return [{severity:'error',code:'INVALID_FIXTURE'}];
  const resources=capabilities.resources;
  if(obj(resources)&&resources.subscribe!==undefined&&typeof resources.subscribe!=='boolean') return [{severity:'error',code:'INVALID_FIXTURE'}];
  const requestedSet=new Set(req), grantedSet=new Set(grant);
  if(grant.some(uri=>!requestedSet.has(uri))||(grant.length>0&&(!obj(resources)||resources.subscribe!==true))) out.push({severity:'error',code:'UNSUPPORTED_GRANT',field:'resourceSubscriptions'});
  if(req.some(uri=>!grantedSet.has(uri))) out.push({severity:'warning',code:'REQUEST_NOT_GRANTED',field:'resourceSubscriptions'});
  const known=new Set<string>([...flags.map(([k])=>k),'resourceSubscriptions']);
  if([requested,honored].some(f=>Object.keys(f).some(k=>!known.has(k)))) out.push({severity:'warning',code:'UNSUPPORTED_EXTENSION_FILTER'});
  return out;
}
