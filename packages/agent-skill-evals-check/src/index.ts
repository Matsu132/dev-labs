import {closeSync,constants,fstatSync,lstatSync,openSync,readSync} from 'node:fs';
import {basename,join,resolve} from 'node:path';

type Findings = {code:string; source?:'evals'|'results'; index?:number; fileIndex?:number}[];
const maxBytes=256*1024, maxCases=128, maxRuns=512, maxCaseFiles=16;
const record=(value:unknown):value is Record<string,unknown>=>
 typeof value==='object'&&value!==null&&!Array.isArray(value);
const safeInteger=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value);
const nonBlank=(value:unknown):boolean=>typeof value==='string'&&value.trim().length>0;
const missing=(error:unknown)=>record(error)&&error.code==='ENOENT';

function readText(path:string):string {
 const fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK|constants.O_NOFOLLOW);
 try{
  if(!fstatSync(fd).isFile())throw new Error();
  const bytes=Buffer.alloc(maxBytes+1);
  let offset=0;
  while(offset<bytes.length){
   const count=readSync(fd,bytes,offset,bytes.length-offset,null);
   if(count===0)break;
   offset+=count;
  }
  if(offset>maxBytes)throw new Error();
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset));
 }finally{closeSync(fd);}
}

function skillName(markdown:string):string|undefined{
 const lines=markdown.split(/\r?\n/);
 if(lines.shift()?.trim()!=='---')return;
 let declared:string|undefined;
 for(const line of lines){
  if(/^---[ \t]*$/.test(line))return declared;
  if(!/^name:/.test(line))continue;
  const next=/^name:[ \t]+(?:([a-z0-9]+(?:-[a-z0-9]+)*)|'([a-z0-9]+(?:-[a-z0-9]+)*)'|"([a-z0-9]+(?:-[a-z0-9]+)*)")(?:[ \t]+#.*)?[ \t]*$/.exec(line);
  if(!next||declared!==undefined)return;
  declared=next[1]??next[2]??next[3];
 }
}

function fileIssue(root:string,path:unknown):string|undefined{
 if(typeof path!=='string'||!path||path.length>512||/[\x00-\x1f\x7f]/.test(path))return 'INVALID_FILE_ENTRY';
 const parts=path.split('/');
 if(path.startsWith('/')||path.includes('\\')||path.includes(':')||parts.includes('..'))return 'UNSAFE_FILE_PATH';
 if(parts.length>32||parts.some(part=>part===''||part==='.'))return 'INVALID_FILE_ENTRY';
 let current=root;
 try{
  for(const [index,part] of parts.entries()){
   current=join(current,part);
   const entry=lstatSync(current);
   if(entry.isSymbolicLink())return 'UNSAFE_FILE_PATH';
   if(index===parts.length-1?!entry.isFile():!entry.isDirectory())return 'FILE_NOT_REGULAR';
  }
 }catch(error){return missing(error)?'FILE_MISSING':'INVALID_FILE_ENTRY';}
}

export function checkEvals(directory:string,options:{requireEvals?:boolean;results?:string}={}):Findings{
 const root=resolve(directory);
 if(!lstatSync(root).isDirectory())throw new Error();
 let fixture:unknown;
 try{
  if(!lstatSync(join(root,'evals')).isDirectory())return [{code:'INVALID_EVALS'}];
  fixture=JSON.parse(readText(join(root,'evals','evals.json')));
 }catch(error){
  return missing(error)?(options.requireEvals||options.results?[{code:'EVALS_MISSING'}]:[]):[{code:'INVALID_EVALS'}];
 }
 if(!record(fixture)||!Array.isArray(fixture.evals)||fixture.evals.length===0||fixture.evals.length>maxCases){
  return [{code:'INVALID_EVALS'}];
 }
 const findings:Findings=[];
 let declared: string|undefined;
 try{declared=skillName(readText(join(root,'SKILL.md')));}catch{/* Invalid, missing or unreadable skill metadata. */}
 if(declared===undefined)findings.push({code:'INVALID_SKILL_NAME'});
 if(typeof fixture.skill_name!=='string'||fixture.skill_name!==basename(root)||
    (declared!==undefined&&fixture.skill_name!==declared))findings.push({code:'SKILL_NAME_MISMATCH'});

 const ids=new Map<number,number>();
 for(const [index,entry] of (fixture.evals as unknown[]).entries()){
  const add=(code:string,fileIndex?:number)=>findings.push({code,source:'evals',index,...(fileIndex===undefined?{}:{fileIndex})});
  if(!record(entry)){add('INVALID_EVAL_CASE');continue;}
  if(!safeInteger(entry.id))add('INVALID_CASE_ID');
  else if(ids.has(entry.id))add('DUPLICATE_CASE_ID');
  else ids.set(entry.id,index);
  if(!nonBlank(entry.prompt))add('EMPTY_OR_INVALID_PROMPT');
  if(!nonBlank(entry.expected_output))add('EMPTY_OR_INVALID_EXPECTED_OUTPUT');
  if(Object.hasOwn(entry,'files')){
   if(!Array.isArray(entry.files)||entry.files.length>maxCaseFiles)add('INVALID_FILES');
   else for(const [fileIndex,path] of (entry.files as unknown[]).entries()){
    const code=fileIssue(root,path);
    if(code)add(code,fileIndex);
   }
  }
 }
 if(options.results!==undefined){
  let saved:unknown;
  try{saved=JSON.parse(readText(options.results));}catch{/* Invalid or unreadable result index. */}
  if(!record(saved)||!Array.isArray(saved.runs)||saved.runs.length>maxRuns){
   findings.push({code:'INVALID_RESULTS'});
   return findings;
  }
  const covered=new Set<number>();
  for(const [index,run] of (saved.runs as unknown[]).entries()){
   if(!record(run)||!safeInteger(run.eval_id))findings.push({code:'INVALID_RESULT_ID',source:'results',index});
   else if(!ids.has(run.eval_id))findings.push({code:'RESULT_WITHOUT_CASE',source:'results',index});
   else covered.add(run.eval_id);
  }
  for(const [id,index] of ids)if(!covered.has(id))findings.push({code:'CASE_WITHOUT_RESULT',source:'evals',index});
 }
 return findings;
}
