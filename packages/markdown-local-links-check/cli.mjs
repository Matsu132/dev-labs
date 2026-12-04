#!/usr/bin/env node
import {closeSync,constants,fstatSync,lstatSync,openSync,opendirSync,readSync} from 'node:fs';
import {join,resolve,posix} from 'node:path';

const maxBytes=262144;
const sourceLimit=32;
const targetLimit=128;
const maxEntries=4096;
const maxLinks=1500;
const rootPath=/^(?:README(?:\.ja)?\.md|docs\/.+\.md)$/i;
const md=/\.md$/i;
const partOk=s=>s.length>0&&s.length<=255&&!/[\x00-\x1F\x7F\\:]/u.test(s);
const args=process.argv.slice(2);
function inputError(code){ process.stderr.write(JSON.stringify({code})+'\n');process.exitCode=2; }

function directoryNames(path){
  const stream=opendirSync(path);
  const names=new Map();
  try{
    let next,count=0;
    while((next=stream.readSync())!==null){
      if(++count>maxEntries)throw Error('LIMIT');
      const folded=next.name.toLowerCase();
      const matches=names.get(folded)??new Set();
      matches.add(next.name);names.set(folded,matches);
    }
  }finally{stream.closeSync();}
  return names;
}

function regularFile(root,name,dirs){
  const bits=name.split('/');
  if(bits.length>24||bits.some(x=>!partOk(x)||x==='.'||x==='..'))return {error:'LINK_PATH'};
  let at=root;
  for(const [i,part] of bits.entries()){
    try{
      if(!dirs.has(at)){
        if(dirs.size>=targetLimit)throw Error('LIMIT');
        dirs.set(at,directoryNames(at));
      }
      const candidates=dirs.get(at).get(part.toLowerCase());
      if(!candidates?.has(part))return {error:candidates?'LINK_CASE':'LINK_MISSING'};
      at=join(at,part);
      const stats=lstatSync(at);
      if(stats.isSymbolicLink())return {error:'LINK_SYMLINK'};
      if(i===bits.length-1&&!stats.isFile()||i<bits.length-1&&!stats.isDirectory())return {error:'LINK_NOT_FILE'};
    }catch(error){return {error:error?.message==='LIMIT'?'WORK_LIMIT':'LINK_READ'};}
  }
  return {path:at};
}

function lines(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK|(constants.O_NOFOLLOW??0));
  try{
    if(!fstatSync(fd).isFile())throw Error('NOT_FILE');
    const bytes=Buffer.alloc(maxBytes+1);
    let length=0;
    while(length<bytes.length){
      const count=readSync(fd,bytes,length,bytes.length-length,null);
      if(!count)break;
      length+=count;
    }
    if(length>maxBytes)throw Error('LIMIT');
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length)).split(/\r\n|\r|\n/);
  }finally{closeSync(fd);}
}

function markdownRows(rows){
  let fence;
  return rows.flatMap((line,i)=>{
    const marker=/^ {0,3}(\x60{3,}|~{3,})(.*)$/u.exec(line);
    if(fence){
      if(marker&&marker[1][0]===fence[0]&&marker[1].length>=fence.length&&!marker[2].trim())fence=undefined;
      return [];
    }
    if(marker&&(marker[1][0]==='~'||!marker[2].includes('\x60'))){fence=marker[1];return [];}
    if(/^(?: {4}|\t)/u.test(line))return [];
    return [{line,number:i+1}];
  });
}

function anchors(rows){
  const found=new Set(),next=new Map();
  for(const {line} of rows){
    const match=/^ {0,3}#{1,6}(?:[ \t]+|$)(.*)$/u.exec(line);
    if(!match)continue;
    const base=match[1].replace(/[ \t]+#+[ \t]*$/u,'').trim().toLowerCase()
      .replace(/[^-\p{L}\p{N}\p{M}_ ]/gu,'').replaceAll(' ','-');
    let key=base;
    if(found.has(key)){
      let i=next.get(base)??1;
      while(found.has(base+'-'+i))i++;
      key=base+'-'+i;
      next.set(base,i+1);
    }
    if(base)found.add(key);
  }
  return found;
}
function codeSpanEnds(line){
  const markers=[...line.matchAll(/\x60+/gu)];
  const endByWidth=new Map(),closeByStart=new Map();
  for(let i=markers.length-1;i>=0;i--){
    const marker=markers[i],length=marker[0].length;
    // Outside code, a backslash consumes one opener; inside code, it is literal.
    const available=length-(escaped(line,marker.index)?1:0);
    const end=endByWidth.get(available);
    if(end!==undefined)closeByStart.set(marker.index,end);
    endByWidth.set(length,marker.index+length);
  }
  return closeByStart;
}

const punctuation=/[!-/:-@\[-\x60{-~]/u;
const entities=new Map([['amp','&'],['lt','<'],['gt','>'],['quot','"'],['apos',"'"],['nbsp','\u00a0']]);
function markdownDestination(raw){
  return raw.replace(/\\([!-/:-@\[-\x60{-~])|&(?:#([0-9]{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]*));/gu,
    (whole,escapedCharacter,decimal,hex,named)=>{
      if(escapedCharacter)return escapedCharacter;
      if(named)return entities.get(named)??whole;
      const point=decimal?Number(decimal):Number.parseInt(hex,16);
      if(point===0||point>0x10ffff||(point>=0xd800&&point<=0xdfff))return '\ufffd';
      return String.fromCodePoint(point);
    });
}
function angleDestinationEnds(line){
  const ends=new Map();
  let closer;
  for(let i=line.length-1;i>=0;i--){
    if((line[i]!=='<'&&line[i]!=='>')||escaped(line,i))continue;
    if(line[i]==='>')closer=i;
    else {
      if(closer!==undefined)ends.set(i,closer);
      // An unescaped '<' inside another angle destination makes it invalid.
      closer=undefined;
    }
  }
  return ends;
}
function* inlineLinks(line){
  const openers=[],codeEnds=codeSpanEnds(line),angleEnds=angleDestinationEnds(line);
  const blank=c=>c===' '||c==='\t';
  for(let i=0;i<line.length;i++){
    // The lexer visits code starts only in prose/labels; consuming a valid
    // destination skips its literal backticks before they can start a span.
    if(codeEnds.has(i)){i=codeEnds.get(i)-1;continue;}
    if(line[i]==='['&&!escaped(line,i)){openers.push(i);continue;}
    if(line[i]!==']'||!openers.length||escaped(line,i))continue;
    const index=openers.pop();
    if(line[i+1]!=='(')continue;
    let first=i+2;
    while(blank(line[first]))first++;
    if(line[first]==='<'){
      const end=angleEnds.get(first);
      if(end===undefined)continue;
      let close=end+1;
      while(blank(line[close]))close++;
      if(line[close]!==')')continue;
      if(end>first+1)yield {index,raw:line.slice(first+1,end)};
      i=close;
      continue;
    }
    let end=first;
    while(end<line.length&&!/[\s)]/u.test(line[end])){
      end+=line[end]==='\\'&&punctuation.test(line[end+1]??'')?2:1;
    }
    let close=end;
    while(blank(line[close]))close++;
    if(end>first&&line[close]===')')yield {index,raw:line.slice(first,end)};
    // Advance past scanned text; retain enclosing labels, as in a linked image.
    i=line[close]===')'?close:Math.max(first-1,close-1);
  }
}

function escaped(line,index){
  let n=0;while(index>0&&line[--index]==='\\')n++;
  return n%2===1;
}

function check(root,sources){
  const dirs=new Map(),cached=new Map(),findings=[];
  const add=(code,source,line)=>findings.push({code,source,...(line===undefined?{}:{line})});
  function lookup(name){
    if(!cached.has(name)){
      if(cached.size>=targetLimit)return {error:'WORK_LIMIT'};
      const file=regularFile(root,name,dirs);
      if(!file.error&&md.test(name)){
        try{file.rows=markdownRows(lines(file.path)); file.anchors=anchors(file.rows);}
        catch(error){file.error=error?.message==='LIMIT'?'WORK_LIMIT':'LINK_READ';}
      }
      cached.set(name,file);
    }
    return cached.get(name);
  }
  let count=0;
  for(const [source,from] of sources.entries()){
    const current=lookup(from);
    if(current.error){add(current.error,source);continue;}
    for(const {line,number} of current.rows){
      for(const {index,raw:token} of inlineLinks(line)){
        const raw=markdownDestination(token);
        if(escaped(line,index)||/^(?:[a-z][a-z0-9+.-]*:|\/)/iu.test(raw))continue;
        if(++count>maxLinks)return [{code:'WORK_LIMIT',source,line:number}];
        const hash=raw.indexOf('#'),rawPath=hash<0?raw:raw.slice(0,hash),rawFragment=hash<0?'':raw.slice(hash+1);
        if(rawPath.includes('?'))continue;
        let decoded,fragment;
        try{decoded=decodeURIComponent(rawPath);fragment=decodeURIComponent(rawFragment);}
        catch{add('LINK_ENCODING',source,number);continue;}
        const name=decoded?posix.normalize(posix.join(posix.dirname(from),decoded)):from;
        if(decoded.startsWith('/')||name==='..'||name.startsWith('../')||decoded.split('/').some(x=>x&&!partOk(x))){
          add('LINK_OUTSIDE_OR_INVALID',source,number);continue;
        }
        const target=lookup(name);
        if(target.error)add(target.error,source,number);
        else if(fragment&&target.anchors&&!target.anchors.has(fragment))add('ANCHOR_MISSING',source,number);
      }
    }
  }
  return findings;
}

const rootArg=args.shift();
if(!rootArg||rootArg.startsWith('-')||args.length===0||args.length>sourceLimit||
   new Set(args).size!==args.length||args.some(x=>!rootPath.test(x)||posix.normalize(x)!==x||!x.split('/').every(partOk)))inputError('INPUT_ARGUMENTS');
else {
  const root=resolve(rootArg);
  try{
    if(!lstatSync(root).isDirectory()){inputError('INPUT_ROOT');}
    else{
      const findings=check(root,args);
      process.stdout.write(JSON.stringify({findings})+'\n');
      process.exitCode=findings.length?1:0;
    }
  }catch{inputError('INPUT_ROOT');}
}
