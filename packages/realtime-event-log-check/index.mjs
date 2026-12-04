import {constants,openSync,readSync,closeSync,fstatSync} from 'node:fs';
const limit=1024*1024;
const boundary='fixture.session.closed';
const known=new Set(['error','session.created','session.updated','conversation.created',
  'conversation.item.create','conversation.item.added','conversation.item.created','conversation.item.done','conversation.item.deleted',
  'response.created','response.done','response.output_item.added','response.output_item.done',
  'response.function_call_arguments.done',boundary]);
const materialized=new Set(['conversation.item.added','conversation.item.created','conversation.item.done']);
const ident=value=>typeof value==='string' && value.length>0 && value.length<=512;
const record=value=>value!==null && typeof value==='object' && !Array.isArray(value);
function load(path){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  if(!fstatSync(fd).isFile()) throw Error();
  const bytes=Buffer.alloc(limit+1);
  let size=0;
  while(size<bytes.length){
   const n=readSync(fd,bytes,size,bytes.length-size,null);
   if(!n) break;
   size+=n;
  }
  if(size>limit) throw Error();
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size));
 } finally{closeSync(fd);}
}
function check(text){
 const lines=text.split(/\r?\n/);
 let rows=0;
 let active=false,closed=false;
 const responses=new Map(),defaultLane=new Set(),calls=new Set(),items=new Set(),findings=[];
 for(const [index,source] of lines.entries()){
  if(source.trim()==='') continue;
  if(++rows>8192) throw Error();
  const e=JSON.parse(source);
  if(!record(e)||!ident(e.type)) throw Error();
  const type=e.type;
  const finding=code=>findings.push({code,line:index+1,type:known.has(type)?type:'other'});
  if(closed){finding('EVENT_AFTER_SESSION_BOUNDARY');continue;}
  if(type==='session.created'){
   if(active) finding('DUPLICATE_SESSION');
   active=true;
   continue;
  }
  if(!active){
   if(type!=='error') finding('EVENT_BEFORE_SESSION');
   continue;
  }
  if(type===boundary){closed=true;continue;}
  if(type==='response.created'||type==='response.done'){
   const response=e.response;
   if(!record(response)||!ident(response.id)) throw Error();
   const id=response.id;
   if(type==='response.created'){
    if(responses.has(id)){finding('DUPLICATE_RESPONSE');continue;}
    if(e.fixture_lane!==undefined && !['default','out_of_band','unknown'].includes(e.fixture_lane)) throw Error();
    const lane=e.fixture_lane ?? (ident(response.conversation_id)?'default':'unknown');
    if(lane==='default'){
     if(defaultLane.size) finding('DEFAULT_RESPONSE_OVERLAP');
     defaultLane.add(id);
    }
    responses.set(id,true);
   } else {
    if(responses.get(id)!==true) finding('RESPONSE_TERMINAL_WITHOUT_OPEN');
    else{
     responses.set(id,false);
     defaultLane.delete(id);
    }
   }
  }
  if(type==='conversation.item.deleted'){
   if(!ident(e.item_id)) throw Error();
   items.delete(e.item_id);
  }
  if(type==='response.function_call_arguments.done'){
   if(!ident(e.call_id)) throw Error();
   calls.add(e.call_id);
  }
  if(materialized.has(type)||type==='conversation.item.create'||type==='response.output_item.added'||type==='response.output_item.done'){
   const item=e.item;
   if(!record(item)||!ident(item.type)) throw Error();
   const previous=e.previous_item_id;
   const conversation=materialized.has(type)||type==='conversation.item.create';
   if(conversation && previous!=null && !ident(previous)) throw Error();
   if(conversation && previous!=null && previous!=='root' && !items.has(previous)) finding('ITEM_PREDECESSOR_UNKNOWN');
   if(materialized.has(type)){
    if(!ident(item.id)) throw Error();
    items.add(item.id);
   }
   if(item.type==='function_call'||item.type==='function_call_output'){
    if(!ident(item.call_id)) throw Error();
    if(item.type==='function_call'&&type!=='conversation.item.create') calls.add(item.call_id);
    else if(item.type==='function_call_output'&&!calls.has(item.call_id)) finding('FUNCTION_OUTPUT_WITHOUT_CALL');
   }
  }
 }
 if(!rows) throw Error();
 return findings;
}
try{
 if(process.argv.length!==3) throw Error();
 const findings=check(load(process.argv[2]));
 console.log(JSON.stringify({findings}));
 process.exitCode=findings.length?1:0;
} catch {
 console.log(JSON.stringify({code:'INVALID_INPUT'}));
 process.exitCode=2;
}
