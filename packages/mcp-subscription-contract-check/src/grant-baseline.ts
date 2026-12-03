const coreFilters=[
 ['toolsListChanged','TOOLS_LIST_CHANGED'],
 ['promptsListChanged','PROMPTS_LIST_CHANGED'],
 ['resourcesListChanged','RESOURCES_LIST_CHANGED'],
] as const;

type CoreCode=typeof coreFilters[number][1];
type Finding={code:`${CoreCode|'RESOURCE_SUBSCRIPTIONS'}_${'ADDED'|'REMOVED'}`;count:number};
type Grant={core:Set<CoreCode>;resources:Set<string>};
export type GrantComparison=
 | {exit:0|1;findings:Finding[]}
 | {exit:2;findings:{code:'INVALID_BASELINE'|'INVALID_CANDIDATE'}[]};

function readGrant(value:unknown):Grant|undefined {
 if(typeof value!=='object'||value===null||Array.isArray(value))return;
 const core=new Set<CoreCode>(),resources=new Set<string>();
 for(const [key,setting] of Object.entries(value as Record<string,unknown>)){
  const coreFilter=coreFilters.find(([field])=>field===key);
  if(coreFilter){
   if(typeof setting!=='boolean')return;
   if(setting)core.add(coreFilter[1]);
  }else if(key==='resourceSubscriptions'){
   if(!Array.isArray(setting)||setting.length>256)return;
   for(const uri of setting as unknown[]){
    if(typeof uri!=='string'||uri.length===0||uri.length>2048)return;
    resources.add(uri);
   }
  }else return;
 }
 return {core,resources};
}

const differenceCount=(before:Set<string>,after:Set<string>)=>{
 let count=0;
 for(const value of before)if(!after.has(value))count++;
 return count;
};

/** Compare two normalized honored grants without normalizing or reporting URI values. */
export function compareHonoredGrants(baseline:unknown,candidate:unknown):GrantComparison {
 const before=readGrant(baseline);
 if(!before)return {exit:2,findings:[{code:'INVALID_BASELINE'}]};
 const after=readGrant(candidate);
 if(!after)return {exit:2,findings:[{code:'INVALID_CANDIDATE'}]};
 const findings:Finding[]=[];
 for(const [,code] of coreFilters){
  if(before.core.has(code)&&!after.core.has(code))findings.push({code:`${code}_REMOVED`,count:1});
  if(!before.core.has(code)&&after.core.has(code))findings.push({code:`${code}_ADDED`,count:1});
 }
 const removed=differenceCount(before.resources,after.resources);
 const added=differenceCount(after.resources,before.resources);
 if(removed)findings.push({code:'RESOURCE_SUBSCRIPTIONS_REMOVED',count:removed});
 if(added)findings.push({code:'RESOURCE_SUBSCRIPTIONS_ADDED',count:added});
 return {exit:findings.some(finding=>finding.code.endsWith('_REMOVED'))?1:0,findings};
}
