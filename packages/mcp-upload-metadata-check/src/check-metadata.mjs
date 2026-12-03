const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const has=(object,key)=>Object.hasOwn(object,key);
const only=(object,keys)=>Object.keys(object).every(key=>keys.includes(key));
const bytes=value=>Number.isSafeInteger(value)&&value>=0;
const mimePattern=/^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i;
const mime=value=>typeof value==='string'&&value.length<=127&&value===value.trim()&&mimePattern.test(value)?value.toLowerCase():undefined;
const nameOk=value=>typeof value==='string'&&value.length>0&&value.length<=255&&
 value===value.trim()&&value!=='.'&&value!=='..'&&
 !Array.from(value).some(character=>character==='/'||character==='\\'||character.charCodeAt(0)<32||character.charCodeAt(0)===127);

const knownTypes=new Map([
 ['pdf','application/pdf'],['png','image/png'],['jpg','image/jpeg'],['jpeg','image/jpeg'],
 ['gif','image/gif'],['webp','image/webp'],['txt','text/plain'],['csv','text/csv'],
 ['json','application/json'],['xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
]);
const knownMimes=new Set(knownTypes.values());

function extension(name){
 const index=name.lastIndexOf('.');
 return index>0&&index<name.length-1?name.slice(index+1).toLowerCase():'';
}

function readPolicy(value){
 if(!record(value)||!only(value,['allowedMimeTypes','maxFileBytes','maxTotalBytes'])||
    !Array.isArray(value.allowedMimeTypes)||value.allowedMimeTypes.length>64||
    !bytes(value.maxFileBytes)||!bytes(value.maxTotalBytes))return;
 const allowed=new Set();
 for(const candidate of value.allowedMimeTypes){
  const type=mime(candidate);
  if(type===undefined||allowed.has(type))return;
  allowed.add(type);
 }
 return {allowed,fileLimit:value.maxFileBytes,totalLimit:BigInt(value.maxTotalBytes)};
}

/** Compare declared synthetic metadata only. This module has no filesystem access. */
export function checkMetadata(input){
 if(!record(input)||!only(input,['policy','uploads'])||!Array.isArray(input.uploads)||
    input.uploads.length>128)return {exit:2,findings:[{code:'INVALID_FIXTURE'}]};
 const policy=readPolicy(input.policy);
 if(!policy)return {exit:2,findings:[{code:'INVALID_POLICY'}]};

 const findings=[];
 const firstSizes=new Map();
 let total=0n;
 let count=0;
 for(const [index,row] of input.uploads.entries()){
  if(!record(row)||!only(row,['name','mimeType','sizeBytes'])||!nameOk(row.name)){
   return {exit:2,findings:[{code:'INVALID_UPLOAD',index}]};
  }
  const declared=mime(row.mimeType);
  if(declared===undefined)findings.push({code:'INVALID_MIME_TYPE',index});
  else{
   if(!policy.allowed.has(declared))findings.push({code:'MIME_NOT_ALLOWED',index});
   const expected=knownTypes.get(extension(row.name));
   if((expected!==undefined||knownMimes.has(declared))&&expected!==declared){
    findings.push({code:'EXTENSION_MIME_MISMATCH',index});
   }
  }

  if(!has(row,'sizeBytes'))findings.push({code:'MISSING_SIZE',index});
  else if(!bytes(row.sizeBytes))findings.push({code:'INVALID_SIZE',index});
  else{
   const size=row.sizeBytes;
   total+=BigInt(size);
   count++;
   if(size>policy.fileLimit)findings.push({code:'FILE_BUDGET_EXCEEDED',index});
   const earlier=firstSizes.get(row.name);
   if(earlier===undefined)firstSizes.set(row.name,{size,index});
   else if(earlier.size!==size)findings.push({code:'DUPLICATE_NAME_SIZE_CONFLICT',index,firstIndex:earlier.index});
  }
 }
 if(total>policy.totalLimit)findings.push({code:'TOTAL_BUDGET_EXCEEDED',count});
 return {exit:findings.length?1:0,findings};
}
