type Location = {eventIndex:number; groupIndex?:number; handlerIndex?:number};
type Finding = {code:string} & Partial<Location>;
type State = Record<string,unknown>;

const events = new Set([
  'SessionStart','Setup','UserPromptSubmit','UserPromptExpansion','PreSkillShellCommand',
  'PreToolUse','PermissionRequest','PermissionDenied','PostToolUse','PostToolUseFailure',
  'PostToolBatch','Notification','MessageDisplay','SubagentStart','SubagentStop','TaskCreated',
  'TaskCompleted','Stop','StopFailure','TeammateIdle','InstructionsLoaded','ConfigChange',
  'CwdChanged','DirectoryAdded','FileChanged','WorktreeCreate','WorktreeRemove','PreCompact',
  'PostCompact','PreModelSwitch','PostModelSwitch','Elicitation','ElicitationResult','SessionEnd',
]);
const handlerTypes = new Set(['command','http','mcp_tool','prompt','agent']);
const maxEvents=64,maxGroups=128,maxHandlers=512,maxMatcherLength=512,maxDepth=24;
const record=(value:unknown):value is State=>
  typeof value==='object'&&value!==null&&!Array.isArray(value);

function matcherKey(value:unknown,event:string):string|undefined {
  if(typeof value!=='string'||value.length>maxMatcherLength)return;
  if(value===''||value==='*')return '';
  const narrow=event==='FileChanged'||event==='StopFailure';
  const literal=narrow?/^[\w|]+$/:/^[\w\- ,|]+$/;
  if(literal.test(value)){
    if(value.split(narrow?/\|/:/[|,]/).some(part=>part.trim()===''))return;
  }else{
    // Syntax only: never evaluate the supplied pattern against anything.
    try{new RegExp(value);}catch{return;}
  }
  return value;
}

function shapeKey(value:unknown,depth=0):string {
  if(depth>maxDepth)throw new Error();
  if(Array.isArray(value))return '['+(value as unknown[]).map(item=>shapeKey(item,depth+1)).join(',')+']';
  if(record(value))return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+shapeKey(value[key],depth+1)).join(',')+'}';
  // Strings, including command fields, are opaque comparison values.
  if(typeof value==='number'&&!Number.isFinite(value))return String(value);
  const encoded=JSON.stringify(value);
  if(encoded===undefined)throw new Error();
  return encoded;
}

export function checkHooks(input:unknown,hooksOnly=false):Finding[] {
  if(!record(input))return [{code:'INVALID_DOCUMENT'}];
  if(!hooksOnly&&!Object.hasOwn(input,'hooks'))return [];
  const hooks=hooksOnly?input:input.hooks;
  if(!record(hooks))return [{code:'INVALID_HOOKS'}];
  const allEvents=Object.entries(hooks);
  if(allEvents.length>maxEvents)return [{code:'INPUT_LIMIT'}];
  let groupsSeen=0,handlersSeen=0;
  const out:Finding[]=[];
  for(const [eventIndex,[event,groups]] of allEvents.entries()){
    if(!events.has(event))out.push({code:'UNKNOWN_EVENT',eventIndex});
    if(!Array.isArray(groups)){out.push({code:'INVALID_EVENT_GROUPS',eventIndex});continue;}
    groupsSeen+=groups.length;
    if(groupsSeen>maxGroups)return [{code:'INPUT_LIMIT'}];
    const byMatcher=new Map<string,Map<string,boolean>>();
    for(const [groupIndex,group] of (groups as unknown[]).entries()){
      const atGroup={eventIndex,groupIndex};
      if(!record(group)||!Array.isArray(group.hooks)){out.push({code:'INVALID_GROUP',...atGroup});continue;}
      const key=matcherKey(Object.hasOwn(group,'matcher')?group.matcher:'',event);
      if(key===undefined)out.push({code:'INVALID_MATCHER',...atGroup});
      const seen=key===undefined?undefined:(byMatcher.get(key)??new Map<string,boolean>());
      if(key!==undefined&&seen!==undefined)byMatcher.set(key,seen);
      handlersSeen+=group.hooks.length;
      if(handlersSeen>maxHandlers)return [{code:'INPUT_LIMIT'}];
      for(const [handlerIndex,handler] of (group.hooks as unknown[]).entries()){
        const location={...atGroup,handlerIndex};
        const add=(code:string)=>out.push({code,...location});
        if(!record(handler)){add('INVALID_HANDLER');continue;}
        const type=handler.type;
        if(!Object.hasOwn(handler,'type')||typeof type!=='string'||type.trim()==='')add('HANDLER_TYPE_MISSING');
        else if(!handlerTypes.has(type))add('UNKNOWN_HANDLER_TYPE');
        if(type==='command'&&(!Object.hasOwn(handler,'command')||typeof handler.command!=='string'||handler.command.trim()===''))add('COMMAND_MISSING');
        if(Object.hasOwn(handler,'timeout')&&(typeof handler.timeout!=='number'||!Number.isFinite(handler.timeout)||handler.timeout<=0))add('INVALID_TIMEOUT');
        if(seen){
          let fingerprint:string;
          try{fingerprint=shapeKey(handler);}catch{return [{code:'INPUT_LIMIT'}];}
          if(seen.get(fingerprint)===false){add('DUPLICATE_HANDLER');seen.set(fingerprint,true);}
          else if(!seen.has(fingerprint))seen.set(fingerprint,false);
        }
      }
    }
  }
  return out;
}
