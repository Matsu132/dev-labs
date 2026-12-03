import {closeSync,constants,fstatSync,openSync,opendirSync,readSync} from 'node:fs';
import {resolve} from 'node:path';

const maxEntries=8192;
const maxNotes=512;
const maxDepth=16;
const maxNoteBytes=256*1024;
const maxVaultBytes=8*1024*1024;
const directoryFlags=constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW;
const noteFlags=constants.O_RDONLY|constants.O_NONBLOCK|constants.O_NOFOLLOW;
const anchored=(fd,name)=>`/proc/self/fd/${fd}${name===undefined?'':'/'+name}`;

function openRoot(input){
  let fd=openSync('/',directoryFlags);
  try{
    for(const name of resolve(input).split('/').filter(Boolean)){
      const child=openSync(anchored(fd,name),directoryFlags);
      closeSync(fd);
      fd=child;
    }
    return fd;
  }catch(error){
    closeSync(fd);
    throw error;
  }
}

function readNote(directory,name,remaining){
  const fd=openSync(anchored(directory,name),noteFlags);
  try{
    const file=fstatSync(fd);
    const limit=Math.min(maxNoteBytes,remaining);
    if(!file.isFile()||file.nlink!==1||file.size>limit)throw new Error();
    const bytes=Buffer.alloc(limit+1);
    let offset=0;
    while(offset<bytes.length){
      const count=readSync(fd,bytes,offset,bytes.length-offset,null);
      if(count===0)break;
      offset+=count;
    }
    if(offset>limit)throw new Error();
    const body=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset));
    return {bytes:offset,body};
  }finally{
    closeSync(fd);
  }
}

/** Linux directory-FD walk: links are never opened, and note targets are never accessed. */
export function readVault(input){
  if(process.platform!=='linux'||!input)throw new Error();
  const root=openRoot(input);
  const notes=[];
  let entries=0,bytes=0;
  function collect(fd,dir,depth){
    if(depth>maxDepth)throw new Error();
    const walk=opendirSync(anchored(fd),{bufferSize:32});
    try{
      for(let entry=walk.readSync();entry!==null;entry=walk.readSync()){
        if(++entries>maxEntries)throw new Error();
        const name=entry.name;
        if(name==='.'||name==='..'||name.includes('/'))throw new Error();
        const relative=dir?dir+'/'+name:name;
        if(entry.isDirectory()){
          const child=openSync(anchored(fd,name),directoryFlags);
          try{collect(child,relative,depth+1);}finally{closeSync(child);}
        }else if(entry.isFile()&&name.endsWith('.md')){
          if(notes.length>=maxNotes)throw new Error();
          const note=readNote(fd,name,maxVaultBytes-bytes);
          bytes+=note.bytes;
          notes.push({path:relative,body:note.body});
        }
      }
    }finally{
      walk.closeSync();
    }
  }
  try{
    collect(root,'',0);
    if(!notes.length)throw new Error();
    return notes.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  }finally{closeSync(root);}
}
