import {posix} from 'node:path';

const maxLinks=10000;
const external=/^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/\/)/;
const portablePath=/^[A-Za-z0-9][A-Za-z0-9_ .-]*(?:\/[A-Za-z0-9][A-Za-z0-9_ .-]*)*\.md$/;
const simpleWikilink=/\[\[([^\x5B\x5D\n]+)\]\]/g;
const inlineLink=/\[[^\x5B\x5D\n]*\]\(\s*(?:<([^>\n]+)>|([^\s()]+))\s*\)/g;

function wikiTarget(value){
  const target=value.split('|',1)[0].split('#',1)[0].trim();
  if(!target||external.test(target))return;
  return target;
}

function markdownTarget(value){
  if(!value||external.test(value)||value.startsWith('/'))return;
  const raw=value.split('#',1)[0];
  let decoded=raw;
  try{decoded=decodeURIComponent(raw);}catch{/* treat invalid encodings literally */}
  if(decoded.endsWith('.md')&&!external.test(decoded)&&!decoded.startsWith('/')&&!decoded.includes('\\'))return decoded;
}

function escapedOpener(line,index){
  let backslashes=0;
  while(index>0&&line[--index]==='\\')backslashes++;
  return backslashes%2===1;
}

// Find equal-width closing runs in one reverse pass. Backslash escapes are
// considered before opening a span; inside code a backslash is literal.
function maskInlineCode(line){
  const runs=Array.from(line.matchAll(/`+/g),match=>({
    start:match.index,width:match[0].length,
  }));
  const nextByWidth=new Map();
  for(let i=runs.length-1;i>=0;i--){
    const run=runs[i];
    run.open=run.start+(escapedOpener(line,run.start)?1:0);
    const width=run.start+run.width-run.open;
    run.close=nextByWidth.get(width);
    nextByWidth.set(run.width,i);
  }
  const masked=[];
  let last=0;
  for(let i=0;i<runs.length;i++){
    const run=runs[i];
    if(run.close===undefined)continue;
    const close=runs[run.close];
    const end=close.start+close.width;
    masked.push(line.slice(last,run.open),' '.repeat(end-run.open));
    last=end;
    i=run.close;
  }
  return masked.length?masked.join('')+line.slice(last):line;
}

/** Resolve link edges against the known vault index, never against the filesystem. */
export function checkLinks(notes,showPaths=false){
  const paths=new Map(),names=new Map();
  for(const [index,note] of notes.entries()){
    paths.set(note.path,index);
    const name=posix.basename(note.path,'.md');
    if(!names.has(name))names.set(name,[]);
    names.get(name).push(index);
  }
  const findings=[],incoming=new Set(),outgoing=new Set();
  let count=0;
  function add(source,line,target,kind){
    if(target===undefined)return;
    if(++count>maxLinks)throw new Error();
    let destination;
    if(kind==='wiki'){
      const bare=target.replace(/\.md$/,'');
      if(bare.includes('/')){
        destination=paths.get(bare+'.md');
      }else{
        const matches=names.get(bare)??[];
        if(matches.length>1){
          findings.push({code:'AMBIGUOUS_WIKILINK',note:source,line});
          return;
        }
        destination=matches[0];
      }
    }else{
      const path=posix.normalize(posix.join(posix.dirname(notes[source].path),target));
      if(path!=='..'&&!path.startsWith('../')&&!path.startsWith('/')){
        destination=paths.get(path);
      }
    }
    if(destination===undefined){
      findings.push({code:kind==='wiki'?'MISSING_WIKILINK_TARGET':'MISSING_MARKDOWN_TARGET',note:source,line});
    }else if(destination!==source){
      outgoing.add(source);
      incoming.add(destination);
    }
  }

  for(const [source,note] of notes.entries()){
    let fence;
    for(const [index,raw] of note.body.split(/\r?\n/).entries()){
      const marker=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(raw);
      if(fence){
        if(marker&&marker[1][0]===fence[0]&&marker[1].length>=fence.length&&marker[2].trim()==='')fence=undefined;
        continue;
      }
      // CommonMark forbids backticks in a backtick fence's info string.
      if(marker&&(marker[1][0]==='~'||!marker[2].includes('`'))){fence=marker[1];continue;}
      const line=maskInlineCode(raw);
      const withoutWiki=line.replace(simpleWikilink,(whole,target,offset)=>{
        if(!escapedOpener(line,offset))add(source,index+1,wikiTarget(target),'wiki');
        return ' '.repeat(whole.length);
      });
      for(const match of withoutWiki.matchAll(inlineLink)){
        const opener=match.index;
        const image=withoutWiki[opener-1]==='!'&&!escapedOpener(withoutWiki,opener-1);
        if(!image&&!escapedOpener(withoutWiki,opener))add(source,index+1,markdownTarget(match[1]??match[2]),'markdown');
      }
    }
  }
  const errors=findings.length;
  for(const [note] of notes.entries()){
    if(!incoming.has(note))findings.push({code:'NO_INBOUND_LINKS',note});
    if(!outgoing.has(note))findings.push({code:'NO_OUTBOUND_LINKS',note});
  }
  return {
    exit:errors?1:0,
    report:{
      noteCount:notes.length,
      findings,
      ...(showPaths?{notes:notes.map(({path},index)=>portablePath.test(path)?{index,path}:{index})}:{}),
    },
  };
}
