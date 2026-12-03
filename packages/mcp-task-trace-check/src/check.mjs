const statuses=new Set(['working','input_required','completed','failed','cancelled']);
const terminal=new Set(['completed','failed','cancelled']);
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const invalid=row=>[{code:'INVALID_FIXTURE',row}];

export function checkTrace(input){
  if(!record(input)||!Array.isArray(input.events)||input.events.length>2000||
    ('incomplete' in input&&typeof input.incomplete!=='boolean')||
    Object.keys(input).some(key=>key!=='events'&&key!=='incomplete'))return invalid(null);

  for(let row=0;row<input.events.length;row++){
    const entry=input.events[row];
    if(!record(entry)||typeof entry.task!=='string'||!entry.task.trim()||entry.task.length>128)return invalid(row);
    const observes=entry.event==='create'||entry.event==='status';
    if(observes?!statuses.has(entry.status):entry.event!=='result'&&entry.event!=='cancel')return invalid(row);
    const fields=observes?['event','task','status']:['event','task'];
    if(Object.keys(entry).some(key=>!fields.includes(key)))return invalid(row);
  }

  const known=new Map();
  const findings=[];
  const add=(code,row)=>findings.push({code,row});
  for(let row=0;row<input.events.length;row++){
    const {event,task,status}=input.events[row];
    const previous=known.get(task);
    if(event==='create'){
      if(previous)add('DUPLICATE_TASK',row);
      else known.set(task,{status,row});
      continue;
    }
    if(!previous){
      add('UNKNOWN_TASK',row);
      continue;
    }
    if(event==='status'){
      if(terminal.has(previous.status)&&previous.status!==status)add('TERMINAL_STATE_CONTRADICTION',row);
      else known.set(task,{status,row});
    }else if(event==='result'&&previous.status!=='completed'){
      add('RESULT_NOT_COMPLETED',row);
    }
    // A cancel request is only intent; it is not a status observation.
  }
  if(!input.incomplete){
    for(const state of known.values()){
      if(!terminal.has(state.status))add('UNFINISHED_TASK',state.row);
    }
  }
  return findings.sort((a,b)=>a.row-b.row);
}
