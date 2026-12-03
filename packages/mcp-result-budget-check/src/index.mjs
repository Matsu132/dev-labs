const maxResults=128;
const maxBlocks=256;
const maxTotalBlocks=4096;
const maxNodes=100000;
const maxDepth=32;

const record=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const positiveLimit=value=>Number.isSafeInteger(value)&&value>0;
const validMime=value=>typeof value==='string'&&value.length<=128&&
  /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i.test(value);
const invalid=()=>({exit:2,report:{findings:[{code:'INVALID_FIXTURE'}]}});
const jsonBytes=value=>Buffer.byteLength(JSON.stringify(value),'utf8');

function withinJsonBudget(value){
  const pending=[[value,0]];
  let seen=0;
  while(pending.length){
    const [entry,depth]=pending.pop();
    if(++seen>maxNodes||depth>maxDepth)return false;
    if(typeof entry==='number'&&!Number.isFinite(entry))return false;
    if(entry!==null&&typeof entry==='object'){
      for(const child of Object.values(entry)){
        if(pending.length+seen>=maxNodes)return false;
        pending.push([child,depth+1]);
      }
    }
  }
  return true;
}

function readPolicy(policy){
  if(!record(policy)||!positiveLimit(policy.maxResultBytes)||!positiveLimit(policy.maxBlockBytes)||
     Object.keys(policy).some(key=>!['maxResultBytes','maxBlockBytes','maxBase64BytesByMime'].includes(key)))return;
  const byMime=new Map();
  if(Object.hasOwn(policy,'maxBase64BytesByMime')){
    const caps=policy.maxBase64BytesByMime;
    if(!record(caps)||Object.keys(caps).length>64)return;
    for(const [key,value] of Object.entries(caps)){
      if(!validMime(key)||!positiveLimit(value)||byMime.has(key.toLowerCase()))return;
      byMime.set(key.toLowerCase(),value);
    }
  }
  return {resultBytes:policy.maxResultBytes,blockBytes:policy.maxBlockBytes,byMime};
}

function decodedSize(data){
  if(typeof data!=='string'||data.length%4!==0)return;
  const padding=data.endsWith('==')?2:data.endsWith('=')?1:0;
  const body=padding?data.slice(0,-padding):data;
  if(/[^A-Za-z0-9+/]/.test(body))return;
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const last=alphabet.indexOf(body.at(-1));
  if((padding===2&&(last<0||(last&15)!==0))||
    (padding===1&&(last<0||(last&3)!==0)))return;
  return data.length/4*3-padding;
}

function binaryMetric(block){
  if(block.type==='image'||block.type==='audio')return {data:block.data,mime:block.mimeType};
  if(block.type==='resource'&&record(block.resource)&&Object.hasOwn(block.resource,'blob')){
    return {data:block.resource.blob,mime:block.resource.mimeType??'application/octet-stream'};
  }
}

function textDensity(text){
  let characters=0,whitespaceCharacters=0,maxSameCharacters=0;
  const frequencies=new Map();
  const recent=Array(8),lagMatches=Array(8).fill(0);
  for(const char of text){
    for(let lag=1;lag<=Math.min(characters,8);lag++){
      if(char===recent[(characters-lag)%8])lagMatches[lag-1]++;
    }
    recent[characters%8]=char;
    characters++;
    if(/\s/u.test(char))whitespaceCharacters++;
    const count=(frequencies.get(char)??0)+1;
    frequencies.set(char,count);
    if(count>maxSameCharacters)maxSameCharacters=count;
  }
  const maxShortRepeatMatches=Math.max(...lagMatches);
  if(characters>=64&&Math.max(whitespaceCharacters,maxSameCharacters,maxShortRepeatMatches)*5>=characters*4){
    return {characters,whitespaceCharacters,maxSameCharacters,maxShortRepeatMatches};
  }
}

/** Size-policy check of local JSON data only. No result values are returned. */
export function checkResultBudgets(input){
  if(!record(input)||Object.keys(input).some(key=>key!=='policy'&&key!=='results')||
    !Array.isArray(input.results)||input.results.length===0||input.results.length>maxResults||
    !withinJsonBudget(input))return invalid();
  const policy=readPolicy(input.policy);
  if(!policy)return invalid();
  const findings=[];
  let blocks=0;
  for(const [result,resultValue] of input.results.entries()){
    if(!record(resultValue)||!Array.isArray(resultValue.content)||resultValue.content.length>maxBlocks)return invalid();
    blocks+=resultValue.content.length;
    if(blocks>maxTotalBlocks)return invalid();
    const bytes=jsonBytes(resultValue);
    if(bytes>policy.resultBytes)findings.push({code:'RESULT_OVER_BUDGET',result,bytes,limit:policy.resultBytes});
    for(const [block,value] of resultValue.content.entries()){
      if(!record(value)||typeof value.type!=='string'||!value.type)return invalid();
      const size=jsonBytes(value);
      if(size>policy.blockBytes)findings.push({code:'BLOCK_OVER_BUDGET',result,block,bytes:size,limit:policy.blockBytes});
      const binary=binaryMetric(value);
      if(binary){
        if(!validMime(binary.mime))return invalid();
        const sizeBeforeEncoding=decodedSize(binary.data);
        if(sizeBeforeEncoding===undefined)return invalid();
        const limit=policy.byMime.get(binary.mime.toLowerCase())??policy.blockBytes;
        const wireBytes=binary.data.length;
        if(wireBytes>limit)findings.push({code:'BASE64_OVER_BUDGET',result,block,bytes:wireBytes,
          decodedBytes:sizeBeforeEncoding,limit});
      }
      if(value.type==='text'){
        if(typeof value.text!=='string')return invalid();
        const density=textDensity(value.text);
        if(density)findings.push({code:'LOW_DENSITY_TEXT',result,block,...density});
      }
    }
  }
  return {exit:findings.some(finding=>finding.code!=='LOW_DENSITY_TEXT')?1:0,report:{findings}};
}
