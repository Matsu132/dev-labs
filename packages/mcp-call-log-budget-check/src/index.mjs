const maxRows=20000;
const maxTools=256;
const maxDuration=86400000;
const toolAlias=/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const allowed=(value,keys)=>Object.keys(value).every(key=>keys.includes(key));
const invalid=code=>({exit:2,report:{summaries:[],findings:[{code}]}});

function utcTimestamp(value,dateOnly=false){
  if(typeof value!=='string')return;
  let canonical=value;
  if(dateOnly&&/^\d{4}-\d{2}-\d{2}$/.test(canonical))canonical+='T00:00:00.000Z';
  else if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(canonical))canonical=canonical.slice(0,-1)+'.000Z';
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(canonical))return;
  const ms=Date.parse(canonical);
  if(Number.isFinite(ms)&&new Date(ms).toISOString()===canonical)return ms;
}

function budget(value){
  return object(value)&&allowed(value,['maxDurationMs','maxErrorRateBps','minCalls'])&&
    integer(value.maxDurationMs,0,maxDuration)&&integer(value.maxErrorRateBps,0,10000)&&
    integer(value.minCalls,1,maxRows);
}

function readPolicy(policy){
  if(!object(policy)||!allowed(policy,['global','byTool','since']))return;
  const global=policy.global;
  if(Object.hasOwn(policy,'global')&&!budget(global))return;
  const byTool=new Map();
  if(Object.hasOwn(policy,'byTool')){
    if(!object(policy.byTool)||Object.keys(policy.byTool).length>maxTools)return;
    for(const [tool,limits] of Object.entries(policy.byTool)){
      if(!toolAlias.test(tool)||!budget(limits))return;
      byTool.set(tool,limits);
    }
  }
  if(global===undefined&&byTool.size===0)return;
  const since=utcTimestamp(policy.since,true);
  if(Object.hasOwn(policy,'since')&&since===undefined)return;
  return {global,byTool,since};
}

function readCall(line,since){
  if(!line||line.length>4096)return;
  let row;
  try{row=JSON.parse(line);}catch{return;}
  if(!object(row)||!allowed(row,['tool','durationMs','outcome','timestamp'])||
    typeof row.tool!=='string'||!toolAlias.test(row.tool)||!integer(row.durationMs,0,maxDuration)||
    (row.outcome!=='success'&&row.outcome!=='error'))return;
  const timestamp=utcTimestamp(row.timestamp);
  if((Object.hasOwn(row,'timestamp')||since!==undefined)&&timestamp===undefined)return;
  return {tool:row.tool,durationMs:row.durationMs,outcome:row.outcome,timestamp};
}

/** Summarize saved synthetic call measurements without sending or replaying anything. */
export function checkCallLog(log,policyInput){
  const policy=readPolicy(policyInput);
  if(!policy)return invalid('INVALID_POLICY');
  if(typeof log!=='string'||log==='')return invalid('INVALID_LOG');
  const lines=log.split(/\r?\n/);
  if(lines.at(-1)==='')lines.pop();
  if(lines.length<1||lines.length>maxRows)return invalid('INVALID_LOG');
  const tools=new Map();
  const malformed=[];
  for(const [index,line] of lines.entries()){
    const row=readCall(line,policy.since);
    if(!row){
      malformed.push({code:'INVALID_LOG_LINE',line:index+1});
      continue;
    }
    if(policy.since!==undefined&&row.timestamp<policy.since)continue;
    if(!tools.has(row.tool)){
      if(tools.size>=maxTools)return invalid('INVALID_LOG');
      tools.set(row.tool,{durations:[],total:0,errors:0});
    }
    const stats=tools.get(row.tool);
    stats.durations.push(row.durationMs);
    stats.total+=row.durationMs;
    if(row.outcome==='error')stats.errors++;
  }
  if(malformed.length)return {exit:2,report:{summaries:[],findings:malformed}};
  const summaries=[],findings=[];
  let breached=false;
  for(const tool of [...tools.keys()].sort()){
    const {durations,total,errors}=tools.get(tool);
    durations.sort((a,b)=>a-b);
    const count=durations.length;
    const p95DurationMs=durations[Math.ceil(95*count/100)-1];
    summaries.push({tool,count,errors,errorRate:errors/count,meanDurationMs:total/count,
      maxDurationMs:durations.at(-1),p95DurationMs});
    const limits=policy.byTool.get(tool)??policy.global;
    if(!limits){
      findings.push({code:'NO_TOOL_POLICY',tool,count});
      continue;
    }
    if(count<limits.minCalls){
      findings.push({code:'INSUFFICIENT_DATA',tool,count,minCalls:limits.minCalls});
      continue;
    }
    if(p95DurationMs>limits.maxDurationMs){
      findings.push({code:'DURATION_BUDGET_EXCEEDED',tool,p95DurationMs,maxDurationMs:limits.maxDurationMs});
      breached=true;
    }
    if(errors*10000>limits.maxErrorRateBps*count){
      findings.push({code:'ERROR_RATE_BUDGET_EXCEEDED',tool,errors,count,maxErrorRateBps:limits.maxErrorRateBps});
      breached=true;
    }
  }
  if(!tools.size)findings.push({code:'NO_CALLS_IN_WINDOW'});
  return {exit:breached?1:0,report:{summaries,findings}};
}
