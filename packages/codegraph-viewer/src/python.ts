import {open,realpath,readdir} from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {findCycles,type CodeGraph} from './index.js';

const ignored=new Set(['node_modules','.git','.next','dist','build','coverage','out','.turbo','.cache','__pycache__','venv']);
const identifier=/^[A-Za-z_][A-Za-z0-9_]*$/;
const dotted=/^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/;
const fromModule=/^(?:\.+(?:[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*)?|[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*)$/;
const ordered=(a:string,b:string)=>a<b?-1:a>b?1:0;

function importNames(text:string,names:RegExp){
  const result:string[]=[];
  for(const item of text.split(',')){
    const [name,alias,asName,...extra]=item.trim().split(/[ \t]+/);
    if(!names.test(name)||extra.length||(alias!==undefined&&(alias!=='as'||!asName||!identifier.test(asName))))return null;
    result.push(name);
  }
  return result;
}

function imports(content:string){
  const statements:{module?:string;names:string[]}[]=[];
  let quote='',nesting=0,continuation=false;
  for(const line of content.split(/\r\n?|\n/)){
    const start=!quote&&nesting===0&&!continuation;
    let visible='',escapedEnd=false;
    for(let i=0;i<line.length;i++){
      const ch=line[i];
      if(quote){
        if(ch==='\\'){
          if(i+1===line.length)escapedEnd=true;
          i++;
        }else if(line.startsWith(quote,i)){
          i+=quote.length-1;
          quote='';
        }
        continue;
      }
      if(ch==='#')break;
      if(ch==='"'||ch==="'"){
        quote=line.startsWith(ch.repeat(3),i)?ch.repeat(3):ch;
        i+=quote.length-1;
        visible+='\0'; // A literal string is not part of the supported import grammar.
        continue;
      }
      if('([{'.includes(ch))nesting++;
      else if(')]}'.includes(ch))nesting=Math.max(0,nesting-1);
      visible+=ch;
    }
    if(quote.length===1&&!escapedEnd)quote='';
    continuation=visible.trimEnd().endsWith('\\');
    if(!start||quote||nesting||continuation||visible.length>4096)continue;
    const lineText=visible.trim();
    const direct=/^import[ \t]+(.+)$/.exec(lineText);
    if(direct){
      const names=importNames(direct[1],dotted);
      if(names)statements.push({names});
      continue;
    }
    const from=/^from[ \t]+([^ \t]+)[ \t]+import[ \t]+(.+)$/.exec(lineText);
    if(from&&fromModule.test(from[1])){
      const names=from[2]==='*'?['*']:importNames(from[2],identifier);
      if(names)statements.push({module:from[1],names});
    }
  }
  return statements;
}

async function readSource(filename:string,max:number){
  const handle=await open(filename,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    const stat=await handle.stat();
    if(!stat.isFile()||stat.size>max)throw Error('Python source scan limit exceeded');
    const data=Buffer.allocUnsafe(max+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await handle.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)throw Error('Python source scan limit exceeded');
    return {size,text:new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size))};
  }finally{await handle.close();}
}

export async function buildPythonGraph(directory:string,{excludeDirs=[]}:{excludeDirs?:readonly string[]}={}):Promise<CodeGraph>{
  const excluded=new Set<string>();
  for(const dir of excludeDirs){
    if([...dir].some(ch=>ch.charCodeAt(0)<32||'\\:*?[]{}'.includes(ch))||
      /[+@!]\(/.test(dir)||dir.split('/').some(part=>!part||part==='.'||part==='..')){
      throw Error('Invalid excluded directory: use a literal slash-separated path relative to the source root');
    }
    excluded.add(dir);
  }
  const root=await realpath(directory);
  const files=new Map<string,string>();
  let entries=0,total=0;
  async function walk(dir:string,prefix=''){
    for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>ordered(a.name,b.name))){
      if(++entries>20000)throw Error('Directory entry limit exceeded');
      if(entry.name.startsWith('.')||ignored.has(entry.name)||entry.isSymbolicLink())continue;
      const full=path.join(dir,entry.name),id=prefix+entry.name;
      if(entry.isDirectory()){
        if(!excluded.has(id))await walk(full,id+'/');
      }else if(entry.isFile()&&entry.name.endsWith('.py')){
        if(files.size>=500)throw Error('Python source scan limit exceeded');
        const {size,text}=await readSource(full,Math.min(1024*1024,20*1024*1024-total));
        total+=size;
        files.set(id,text);
      }
    }
  }
  await walk(root);

  const modules=new Map<string,string>(),roots=new Set<string>();
  function validPackage(parts:string[]){
    return parts.every((part,i)=>identifier.test(part)&&files.has(parts.slice(0,i+1).join('/')+'/__init__.py'));
  }
  for(const id of [...files.keys()].sort(ordered)){
    const parts=id.split('/'),name=parts.pop()!.slice(0,-3);
    if(!validPackage(parts)||!identifier.test(name))continue;
    if(name==='__init__'&&!parts.length)continue;
    const module=(name==='__init__'?parts:[...parts,name]).join('.');
    // A regular package wins if both package/__init__.py and package.py exist.
    if(!modules.has(module)||name==='__init__')modules.set(module,id);
    roots.add(module.split('.')[0]);
  }

  const edges:CodeGraph['edges']=[],unresolved:CodeGraph['unresolved']=[];
  const seen=new Set<string>(),missing=new Set<string>();
  function add(from:string,module:string,specifier:string,prefix?:string){
    const to=modules.get(module);
    if(to!==undefined){
      const key=JSON.stringify([from,to]);
      if(seen.has(key))return;
      if(edges.length>=10000)throw Error('Edge limit exceeded');
      seen.add(key);
      edges.push({from,to,kind:'import',typeOnly:false});
    }else{
      const key=JSON.stringify([from,specifier]);
      if(missing.has(key))return;
      if(unresolved.length>=10000)throw Error('Python unresolved import limit exceeded');
      missing.add(key);
      const external=prefix!==undefined&&!roots.has(prefix);
      unresolved.push(external?{from,specifier,external:true}:{from,specifier});
    }
  }
  for(const [id,text] of files){
    const parent=id.split('/').slice(0,-1);
    for(const statement of imports(text)){
      if(statement.module===undefined){
        for(const name of statement.names)add(id,name,name,name.split('.')[0]);
        continue;
      }
      const raw=statement.module;
      let dots=0;
      while(raw[dots]==='.')dots++;
      const prefix=raw.slice(dots);
      if(dots&&(dots>parent.length||!validPackage(parent))){
        for(const name of statement.names)add(id,'',raw+':'+name);
        continue;
      }
      const base=dots?[...parent.slice(0,parent.length-dots+1),...(prefix?[prefix]:[])].join('.'):prefix;
      const externalRoot=dots?undefined:base.split('.')[0];
      for(const name of statement.names){
        const sub=base+'.'+name;
        if(name!=='*'&&modules.has(sub))add(id,sub,raw+':'+name,externalRoot);
        else if(modules.get(base)!==id)add(id,base,raw+':'+name,externalRoot);
      }
    }
  }
  const ids=[...files.keys()].sort(ordered);
  edges.sort((a,b)=>ordered(a.from,b.from)||ordered(a.to,b.to));
  unresolved.sort((a,b)=>ordered(a.from,b.from)||ordered(a.specifier,b.specifier));
  return {nodes:ids.map(id=>({id,symbols:[]})),edges,cycles:findCycles(ids,edges),unresolved};
}
