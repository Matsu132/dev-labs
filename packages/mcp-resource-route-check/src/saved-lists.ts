import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {checkRoutes} from './index.js';

const maxBytes=4*1024*1024;
const record=(value:unknown):value is Record<string,unknown>=>
  value!==null&&typeof value==='object'&&!Array.isArray(value);

async function readResult(path:string):Promise<unknown>{
  const handle=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    if(!(await handle.stat()).isFile())throw Error('Expected a regular file');
    const buffer=Buffer.alloc(maxBytes+1);
    let length=0;
    while(length<buffer.length){
      const {bytesRead}=await handle.read(buffer,length,buffer.length-length,null);
      if(!bytesRead)break;
      length+=bytesRead;
    }
    if(length>maxBytes)throw Error('Result too large');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,length))) as unknown;
  }finally{await handle.close();}
}

function extract(input:unknown,list:'resources'|'resourceTemplates',uri:'uri'|'uriTemplate',limit:number):string[]{
  if(!record(input)||'nextCursor' in input||!Array.isArray(input[list])||input[list].length>limit)throw Error('Invalid list');
  return (input[list] as unknown[]).map(entry=>{
    if(!record(entry)||typeof entry[uri]!=='string')throw Error('Invalid entry');
    return entry[uri];
  });
}

try{
  const [resourceFile,templateFile]=process.argv.slice(2);
  if(process.argv.length!==4||!resourceFile||!templateFile)throw Error('Invalid arguments');
  const samples=extract(await readResult(resourceFile),'resources','uri',1000);
  const templates=extract(await readResult(templateFile),'resourceTemplates','uriTemplate',200);
  const findings=checkRoutes({templates,samples});
  console.log(JSON.stringify({findings},null,2));
  process.exitCode=findings.some(f=>f.code==='INVALID_FIXTURE')?2:findings.length?1:0;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_FIXTURE'}]},null,2));
  process.exitCode=2;
}
