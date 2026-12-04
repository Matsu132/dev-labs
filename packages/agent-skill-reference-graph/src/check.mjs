import {constants} from 'node:fs';
import {lstat,open,realpath} from 'node:fs/promises';
import path from 'node:path';

const entry='SKILL.md',maxFile=128*1024,maxTotal=1024*1024,maxDocs=128,maxEdges=4096;
const isMd=name=>/\.(?:md|markdown)$/iu.test(name);
const bad=()=>{throw Error('Unsupported local fixture');};
const rootPath=(...parts)=>path.join(...parts);

function* proseLinks(text){
  const inline=/\[(?:\\.|[^\[\]\\]){0,256}\]\(\s*(?:<((?:\\[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]|\\(?![\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])|[^<>\\\r\n]){1,512})>|((?:\\[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]|\\(?![\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])|[^()<>\\\s]){1,512}))(?:[ \t]+(?:"[^"\r\n]*"|'[^'\r\n]*'))?[ \t]*\)/gu;
  const ticks=[...text.matchAll(/\x60+/gu)];
  let nextTick=0,coveredUntil=0;
  // Consume the first valid construct in source order. A code span hides
  // links inside it, but a valid link/image consumes its raw destination
  // before any backticks there can act as prose delimiters.
  for(const match of text.matchAll(inline)){
    const index=match.index;
    if(index<coveredUntil)continue;
    while(nextTick<ticks.length&&ticks[nextTick].index<index){
      const start=ticks[nextTick++];
      if(start.index<coveredUntil)continue;
      const escaped=escapedAt(text,start.index)?1:0;
      const length=start[0].length-escaped;
      if(length===0)continue;
      let close=nextTick;
      while(close<ticks.length&&ticks[close][0].length!==length)close++;
      if(close===ticks.length)continue;
      coveredUntil=ticks[close].index+ticks[close][0].length;
      nextTick=close+1;
      if(index<coveredUntil)break;
    }
    if(index<coveredUntil||escapedAt(text,index))continue;
    coveredUntil=index+match[0].length;
    if(text[index-1]==='!'&&!escapedAt(text,index-1))continue;
    yield match;
  }
}

function escapedAt(line,index){
  let start=index;
  while(start>0&&line[start-1]==='\\')start--;
  return (index-start)%2===1;
}

const destinationEntities=new Map([
  ['amp','&'],['AMP','&'],['quot','"'],['QUOT','"'],['apos',"'"],['lt','<'],['LT','<'],
  ['gt','>'],['GT','>'],['nbsp','\u00a0'],['copy','\u00a9'],['reg','\u00ae'],
  ['ndash','\u2013'],['mdash','\u2014'],['colon',':'],['sol','/'],['bsol','\\'],
  ['num','#'],['quest','?'],['percnt','%'],['period','.'],['lpar','('],['rpar',')'],
  ['lowbar','_'],['Tab','\t'],['NewLine','\n'],
]);
const legacyNumeric='\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
function normalizeDestination(target){
  return target.replace(/\\([\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])|&(?:#([0-9]{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]{1,31}));/gu,
    (token,escaped,decimal,hex,name)=>{
      if(escaped!==undefined)return escaped;
      if(name!==undefined)return destinationEntities.get(name)??token;
      const number=decimal===undefined?Number.parseInt(hex,16):Number(decimal);
      if(number===0||number>0x10ffff||(number>=0xd800&&number<=0xdfff))return '\ufffd';
      if(number>=0x80&&number<=0x9f)return legacyNumeric[number-0x80];
      return String.fromCodePoint(number);
    });
}

function* links(markdown,rootFile){
  const lines=markdown.split(/\r\n?|\n/u);
  if(lines.length>5000)bad();
  let fence=null,frontmatter=rootFile&&lines[0].trim()==='---';
  for(const [i,line] of lines.entries()){
    if(frontmatter){
      if(i>0&&line.trim()==='---')frontmatter=false;
      continue;
    }
    if(line.length>4096)bad();
    const prefix=/^(?: {0,3}>[ \t]?)+/u.exec(line)?.[0]??'';
    const quote=prefix.length,quoteDepth=prefix.split('>').length-1;
    const text=line.slice(quote);
    if(fence){
      const end=/^ {0,3}(\x60{3,}|~{3,})[ \t]*$/u.exec(text);
      if(end&&fence.quoteDepth===quoteDepth&&end[1][0]===fence.marker&&end[1].length>=fence.length){
        fence=null;
        continue;
      }
      // Leaving a quote ends its fence; the current line belongs to the
      // outer context and can itself open a new fence.
      if(fence.quoteDepth>quoteDepth)fence=null;
      else continue;
    }
    const start=/^ {0,3}(\x60{3,}|~{3,})/u.exec(text);
    // CommonMark disallows backticks in a backtick fence's info string.
    if(start&&(start[1][0]!=='\x60'||!text.slice(start[0].length).includes('\x60'))){
      fence={quoteDepth,marker:start[1][0],length:start[1].length};
      continue;
    }
    if(/^(?: {4}|\t)/u.test(text))continue;
    for(const match of proseLinks(text)){
      const column=match.index+quote+1;
      const target=normalizeDestination(match[1]??match[2]);
      yield {target,line:i+1,column};
    }
  }
}

function localTarget(from,raw){
  if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/iu.test(raw))return;
  const value=raw.split(/[?#]/u,1)[0];
  if(!value)return;
  if(value.startsWith('/'))return null;
  const parts=from.split('/').slice(0,-1);
  for(const encoded of value.split('/')){
    let part;
    try{part=decodeURIComponent(encoded);}catch{return null;}
    if(!part||/[/\\:\u0000-\u001f\u007f]/u.test(part))return null;
    if(part==='.')continue;
    if(part==='..'){
      if(!parts.length)return null;
      parts.pop();
    }else parts.push(part);
  }
  return parts.length&&parts.length<=32?parts.join('/'):null;
}

async function localFile(root,id){
  let current=root;
  const parts=id.split('/');
  for(const [index,part] of parts.entries()){
    current=rootPath(current,part);
    let info;
    try{info=await lstat(current);}catch(e){if(e?.code==='ENOENT'||e?.code==='ENOTDIR')return 'missing';throw e;}
    if(info.isSymbolicLink())return 'unsafe';
    if(index+1===parts.length?!info.isFile():!info.isDirectory())return 'missing';
  }
  return 'found';
}

async function readMarkdown(root,id,max){
  const file=rootPath(root,id);
  if(await realpath(file)!==file)bad();
  const handle=await open(file,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    if(!(await handle.stat()).isFile())bad();
    const data=Buffer.alloc(max+1);
    let size=0;
    while(size<data.length){
      const {bytesRead}=await handle.read(data,size,data.length-size,null);
      if(!bytesRead)break;
      size+=bytesRead;
    }
    if(size>max)bad();
    return {size,text:new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,size))};
  }finally{await handle.close();}
}

export async function checkReferences(directory){
  const root=path.resolve(directory);
  if(!(await lstat(root)).isDirectory())bad();
  const canonical=await realpath(root);
  if(await localFile(canonical,entry)!=='found')bad();
  const queue=[entry],depth=new Map([[entry,0]]),edges=new Map(),checks=new Map(),findings=[];
  let total=0,count=0;
  const add=(code,file,{line,column})=>findings.push({code,file,line,column});
  for(let i=0;i<queue.length;i++){
    const file=queue[i],row=[];
    const {size,text}=await readMarkdown(canonical,file,Math.min(maxFile,maxTotal-total));
    total+=size;
    for(const location of links(text,file===entry)){
      if(++count>maxEdges)bad();
      const to=localTarget(file,location.target);
      if(to===undefined)continue;
      if(to===null){if(file!==entry)add('UNSAFE_REFERENCE',file,location);continue;}
      let result=checks.get(to);
      if(result===undefined){result=await localFile(canonical,to);checks.set(to,result);}
      if(result!=='found'){
        if(file!==entry)add(result==='unsafe'?'UNSAFE_REFERENCE':'MISSING_REFERENCE',file,location);
        continue;
      }
      if(!isMd(to))continue;
      row.push({...location,to});
      if(!depth.has(to)){
        if(queue.length>=maxDocs)bad();
        depth.set(to,depth.get(file)+1);
        queue.push(to);
        if(file!==entry)add('DEEP_REFERENCE',file,location);
      }
    }
    edges.set(file,row);
  }
  const visiting=new Set(),finished=new Set();
  function walk(id){
    visiting.add(id);
    for(const edge of edges.get(id)){
      if(visiting.has(edge.to))add('REFERENCE_CYCLE',id,edge);
      else if(!finished.has(edge.to))walk(edge.to);
    }
    visiting.delete(id);finished.add(id);
  }
  walk(entry);
  return findings;
}
