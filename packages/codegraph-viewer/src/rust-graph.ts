import {constants} from 'node:fs';
import {open,opendir,realpath} from 'node:fs/promises';
import path from 'node:path';
import {findCycles,type CodeGraph} from './index.js';

const ignored=new Set(['target','node_modules','build','dist','coverage']);
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const ident='[A-Za-z_][A-Za-z0-9_]*';
const visibility='(?:pub(?:\\([\\w: \\t]+\\))?[ \\t]+)?';
const moduleRule=new RegExp('^'+visibility+'mod[ \\t]+('+ident+')[ \\t]*;$');
const useRule=new RegExp('^'+visibility+'use[ \\t]+('+ident+'(?:::'+ident+')*(?:::\\*)?)(?:[ \\t]+as[ \\t]+'+ident+')?[ \\t]*;$');
const rawStart=/^(?:br|cr|r)(#{0,255})"/;
const charLiteral=/^'(?:[^'\\\r\n]|\\(?:[^\r\n]|x[0-9A-Fa-f]{2}|u\{[0-9A-Fa-f_]+\}))'/u;

function declarations(text:string){
  const items:{kind:'mod'|'use';value:string}[]=[];
  let comment=0,delimiter='',escaped=false,scope=0,attribute=false,attributeDepth=0,rawString=false;
  for(const line of text.split(/\r\n?|\n/u)){
    // A physical newline consumes any trailing escape, not the open delimiter.
    escaped=false;
    const atTop=scope===0&&!delimiter;
    let visible='';
    for(let i=0;i<line.length;i++){
      const char=line[i],pair=line.slice(i,i+2);
      if(comment){
        if(pair==='/*'){comment++;i++;}
        else if(pair==='*/'){comment--;i++;visible+=' ';}
        continue;
      }
      if(delimiter){
        if(!rawString&&delimiter==='"'&&char==='\\'&&!escaped){escaped=true;continue;}
        if(!escaped&&line.startsWith(delimiter,i)){i+=delimiter.length-1;delimiter='';}
        escaped=false;
        continue;
      }
      if(pair==='//')break;
      if(pair==='/*'){comment++;i++;visible+=' ';continue;}
      if((char==='r'||char==='b'||char==='c')&&(i===0||!/[A-Za-z0-9_]/u.test(line[i-1]))){
        const raw=/^(?:r|br|cr)#*"/u.test(line.slice(i,i+260))?rawStart.exec(line.slice(i,i+260)):null;
        if(raw){rawString=true;delimiter='"'+raw[1];i+=raw[0].length-1;visible+='\0';continue;}
      }
      if(char==='"'){rawString=false;delimiter='"';visible+='\0';continue;}
      if(char==="'"){
        const literal=charLiteral.exec(line.slice(i,i+32));
        if(literal){i+=literal[0].length-1;visible+='\0';continue;}
      }
      if('{(['.includes(char))scope++;
      else if('})]'.includes(char))scope=Math.max(0,scope-1);
      visible+=char;
    }
    if(!atTop&&!attributeDepth)continue;
    let content=visible.trim();
    // A same-line item consumes its attributes, even though the item is skipped.
    while(attributeDepth||content.startsWith('#[')||content.startsWith('#![')){
      let offset=0;
      if(!attributeDepth){
        const inner=content.startsWith('#![');
        if(!inner)attribute=true;
        offset=inner?3:2;
        attributeDepth=1;
      }
      while(offset<content.length&&attributeDepth){
        const token=content[offset++];
        if(token==='[')attributeDepth++;
        if(token===']')attributeDepth--;
      }
      content=content.slice(offset).trimStart();
      if(attributeDepth)break;
    }
    if(!content||attributeDepth)continue;
    const skip=attribute||scope!==0||!!delimiter||content.length>4096;
    attribute=false;
    if(skip)continue;
    const mod=moduleRule.exec(content);
    if(mod) items.push({kind:'mod',value:mod[1]});
    const use=useRule.exec(content);
    if(use) items.push({kind:'use',value:use[1]});
  }
  return items;
}

async function readSource(filename:string,max:number){
  if(await realpath(filename)!==filename)throw Error('Rust source must not be a symbolic link');
  const handle=await open(filename,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    const stat=await handle.stat();
    if(!stat.isFile()||stat.size>max)throw Error('Rust source scan limit exceeded');
    const data=Buffer.allocUnsafe(max+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await handle.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)throw Error('Rust source scan limit exceeded');
    return {size,text:new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size))};
  }finally{await handle.close();}
}

export async function buildRustGraph(directory:string):Promise<CodeGraph>{
  const root=await realpath(directory);
  const files=new Set<string>();
  const queue=[''];
  let entries=0;
  for(let cursor=0;cursor<queue.length;cursor++){
    const dir=queue[cursor];
    const fullDir=path.resolve(root,dir);
    if(await realpath(fullDir)!==fullDir)throw Error('Rust scan must not follow symbolic links');
    for await(const entry of await opendir(fullDir)){
      if(++entries>20000)throw Error('Rust directory entry limit exceeded');
      if(entry.isSymbolicLink()||entry.name.startsWith('.')||ignored.has(entry.name))continue;
      const id=dir+entry.name;
      if(entry.isDirectory()){
        if(id.split('/').length>=64)throw Error('Rust directory depth limit exceeded');
        queue.push(id+'/');
      }else if(entry.isFile()&&entry.name.endsWith('.rs')){
        if(files.size>=500)throw Error('Rust source scan limit exceeded');
        files.add(id);
      }
    }
  }
  const rootFiles=['lib.rs','main.rs'].filter(file=>files.has(file));
  if(rootFiles.length!==1)throw Error('Select one crate source directory containing only one of lib.rs or main.rs');
  const modules=new Map([['',rootFiles[0]]]);
  const parsed=new Map<string,ReturnType<typeof declarations>>();
  const external=new Set<string>();
  const edges:CodeGraph['edges']=[], unresolved:CodeGraph['unresolved']=[];
  const edgesSeen=new Set<string>(),missingSeen=new Set<string>();
  function edge(from:string,to:string){
    const key=JSON.stringify([from,to]);
    if(edgesSeen.has(key))return;
    if(edges.length>=10000)throw Error('Rust edge limit exceeded');
    edgesSeen.add(key);
    edges.push({from,to,kind:'import',typeOnly:false});
  }
  function missing(from:string,specifier:string){
    const key=JSON.stringify([from,specifier]);
    if(missingSeen.has(key))return;
    if(unresolved.length>=10000)throw Error('Rust unresolved import limit exceeded');
    missingSeen.add(key);
    unresolved.push({from,specifier});
  }
  let total=0;
  for(const [module,id] of modules){
    const {size,text}=await readSource(path.join(root,id),Math.min(1024*1024,20*1024*1024-total));
    total+=size;
    const items=declarations(text);
    parsed.set(id,items);
    for(const item of items){
      if(item.kind!=='mod')continue;
      const child=module?module+'/'+item.value:item.value;
      const targets=[child+'.rs',child+'/mod.rs'].filter(file=>files.has(file));
      if(targets.length!==1){missing(id,'mod '+item.value);continue;}
      modules.set(child,targets[0]);
      edge(id,targets[0]);
    }
  }
  for(const [id,items] of parsed){
    for(const item of items){
      if(item.kind!=='use')continue;
      const [namespace,...segments]=item.value.split('::');
      if(namespace==='self'||namespace==='super'){
        missing(id,'relative-unresolved:'+item.value);
      }else if(namespace==='crate'){
        const target=segments.length?modules.get(segments.join('/')):undefined;
        // The final segment can be a symbol or wildcard of a known module, including the crate root.
        const owner=segments.length>0?modules.get(segments.slice(0,-1).join('/')):undefined;
        const destination=target??owner;
        if(destination===undefined)missing(id,item.value);
        else if(destination!==id)edge(id,destination);
      }else{
        const externalId='external:'+namespace;
        if(!external.has(externalId)&&external.size>=500)throw Error('Rust external node limit exceeded');
        external.add(externalId);
        edge(id,externalId);
      }
    }
  }
  const ids=[...parsed.keys(),...external].sort(compare);
  edges.sort((a,b)=>compare(a.from,b.from)||compare(a.to,b.to));
  unresolved.sort((a,b)=>compare(a.from,b.from)||compare(a.specifier,b.specifier));
  return {nodes:ids.map(id=>({id,symbols:[]})),edges,cycles:findCycles(ids,edges),unresolved};
}
