const methods=new Set(['message/send','message/stream','tasks/get','tasks/cancel']);
const terminal=new Set(['completed','failed','canceled','rejected']);
const states=new Set(['submitted','working','input-required','auth-required',...terminal]);
const fields=new Set(['method','task','created','state','artifacts']);
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const label=value=>typeof value==='string'&&value.length<=128&&value.trim().length>0;
const invalid=(code,row)=>({status:2,findings:[{code,row}]});

function validate(entry){
  if(!record(entry)||Object.keys(entry).some(key=>!fields.has(key))||
    typeof entry.method!=='string'||!label(entry.task))return 'INVALID_FIXTURE';
  if(!methods.has(entry.method))return 'UNKNOWN_METHOD';
  if('state' in entry&&!states.has(entry.state))return 'UNKNOWN_STATE';
  if(('created' in entry&&typeof entry.created!=='boolean')||
    ('artifacts' in entry&&(!Array.isArray(entry.artifacts)||entry.artifacts.length>100||
      !entry.artifacts.every(label))))return 'INVALID_FIXTURE';
  const sender=entry.method==='message/send'||entry.method==='message/stream';
  if(entry.created&&(!sender||!entry.state))return 'INVALID_FIXTURE';
  if((entry.method==='message/send'||entry.method==='tasks/get')&&!entry.state)return 'INVALID_FIXTURE';
  if(entry.method==='message/stream'&&!entry.state&&!entry.artifacts?.length)return 'INVALID_FIXTURE';
}

export function checkTrace(input){
  if(!Array.isArray(input)||input.length>2000)return invalid('INVALID_FIXTURE',null);
  for(let row=0;row<input.length;row++){
    const code=validate(input[row]);
    if(code)return invalid(code,row);
  }
  const known=new Map();
  const findings=[];
  const report=(code,row)=>findings.push({code,row});
  for(let row=0;row<input.length;row++){
    const {task,created,state,artifacts=[]}=input[row];
    const previous=known.get(task);
    if(created){
      if(previous)report('DUPLICATE_TASK',row);
      else known.set(task,{state,artifacts:new Set(artifacts)});
      continue;
    }
    if(!previous){
      report('UNKNOWN_TASK',row);
      continue;
    }
    const closed=terminal.has(previous.state);
    if(state&&state!==previous.state&&(closed||state==='submitted')){
      report('INVALID_TRANSITION',row);
    }else if(state)previous.state=state;
    if(closed&&artifacts.some(id=>!previous.artifacts.has(id))){
      report('ARTIFACT_AFTER_TERMINAL',row);
    }else for(const id of artifacts)previous.artifacts.add(id);
  }
  return {status:findings.length?1:0,findings};
}
