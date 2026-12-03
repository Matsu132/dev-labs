const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const streams=new Set(['stdin','stdout','stderr']);
const validId=value=>typeof value==='string'||typeof value==='number'&&Number.isFinite(value);
const invalid=row=>[{code:'INVALID_FIXTURE',row}];

function classify(message){
  if(!record(message)||message.jsonrpc!=='2.0')return;
  if('method' in message){
    if(typeof message.method!=='string'||!message.method||'result' in message||'error' in message||
      ('params' in message&&!record(message.params)))return;
    if(!('id' in message))return 'notification';
    if(validId(message.id))return 'request';
    return;
  }
  if(!validId(message.id)||'params' in message||('result' in message)===('error' in message))return;
  if('result' in message&&record(message.result))return 'response';
  if(record(message.error)&&Number.isInteger(message.error.code)&&typeof message.error.message==='string')return 'response';
}

export function checkTranscript(input){
  if(!Array.isArray(input)||input.length>2000)return invalid(null);
  for(let row=0;row<input.length;row++){
    const entry=input[row];
    if(!record(entry)||Object.keys(entry).length!==2||!streams.has(entry.stream)||
      typeof entry.line!=='string'||Buffer.byteLength(entry.line)>65536)return invalid(row);
  }
  const pending={stdin:new Set(),stdout:new Set()};
  const findings=[];
  const add=(code,row)=>findings.push({code,row});
  for(let row=0;row<input.length;row++){
    const {stream,line}=input[row];
    if(stream==='stderr')continue;
    if(line.includes('\n')||line.includes('\r')){
      add('MULTILINE_FRAME',row);
      continue;
    }
    let message;
    try{message=JSON.parse(line);}catch{
      add('INVALID_JSON',row);
      continue;
    }
    const type=classify(message);
    if(!type)add('INVALID_MESSAGE',row);
    else if(type==='request'){
      if(pending[stream].has(message.id))add('OUTSTANDING_ID_REUSED',row);
      else pending[stream].add(message.id);
    }else if(type==='response'){
      const requestStream=stream==='stdin'?'stdout':'stdin';
      if(!pending[requestStream].delete(message.id))add('UNMATCHED_RESPONSE',row);
    }
  }
  return findings;
}
