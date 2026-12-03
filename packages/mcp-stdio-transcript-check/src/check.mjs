const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const streams=new Set(['stdin','stdout','stderr']);
const jsonNumber=/^(-?)([0-9]+)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/;
const unreadableIdErrors=new Set([-32700,-32600]);

function exactSafeInteger(value,source){
  if(!Number.isSafeInteger(value)||typeof source!=='string')return false;
  const match=jsonNumber.exec(source);
  if(!match)return false;
  const [,sign,whole,fraction='',exp='0']=match;
  const digits=(whole+fraction).replace(/^0+/,'');
  if(!digits)return value===0;
  const power=Number(exp)-fraction.length;
  if(!Number.isSafeInteger(power))return false;
  const point=digits.length+power;
  if(point<1||point>16)return false;
  // JSON.parse can round a nonintegral suffix away even for a safe result.
  if(power<0&&!/^0*$/.test(digits.slice(point)))return false;
  const integer=power<0?digits.slice(0,point):digits+'0'.repeat(power);
  return sign+integer===String(value);
}

const validId=(value,source)=>typeof value==='string'||exactSafeInteger(value,source);
const invalid=row=>[{code:'INVALID_FIXTURE',row}];

function classify(message,idSource,errorCodeSource){
  if(!record(message)||message.jsonrpc!=='2.0')return;
  if('method' in message){
    if(typeof message.method!=='string'||!message.method||'result' in message||'error' in message||
      ('params' in message&&!record(message.params)))return;
    if(!('id' in message))return 'notification';
    if(validId(message.id,idSource))return 'request';
    return;
  }
  if('params' in message||('result' in message)===('error' in message))return;
  const idKnown=validId(message.id,idSource);
  if('result' in message)return idKnown&&record(message.result)?'response':undefined;
  if(!record(message.error)||!Number.isInteger(message.error.code)||typeof message.error.message!=='string')return;
  if(idKnown)return 'response';
  if((!Object.hasOwn(message,'id')||message.id===null)&&
     unreadableIdErrors.has(message.error.code)&&exactSafeInteger(message.error.code,errorCodeSource)){
    return 'uncorrelatedProtocolError';
  }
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
    const idSources=new WeakMap(),codeSources=new WeakMap();
    try{
      message=JSON.parse(line,function(key,value,context){
        if(typeof value==='number'){
          if(key==='id')idSources.set(this,context.source);
          if(key==='code')codeSources.set(this,context.source);
        }
        return value;
      });
    }catch{
      add('INVALID_JSON',row);
      continue;
    }
    const type=classify(message,idSources.get(message),codeSources.get(message?.error));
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
