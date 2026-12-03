const maxLines=50000;
const maxLineLength=65536;
const maxRowNodes=4096;
const maxDepth=20;
const codes=['PRIVATE_KEY_HEADER','KEY_PREFIX_MARKER','SENSITIVE_ASSIGNMENT','BEARER_HEADER','URL_USERINFO'];
const privateHeader=/-----BEGIN (?:[A-Z0-9][A-Z0-9 -]{0,48} )?PRIVATE KEY-----/;
const keyPrefix=/(?:^|[^A-Za-z0-9_-])(?:sk-|ghp_|github_pat_|AKIA)[A-Za-z0-9_.~-]{8,256}/;
const sensitiveKey=/^(?:api[-_]?key|access[-_]?token|auth[-_]?token|client[-_]?secret|password|secret|token)$/i;
const assignment=/(?:^|[^A-Za-z0-9_])["']?(?:api[-_]?key|access[-_]?token|auth[-_]?token|client[-_]?secret|password|secret|token)["']?[ \t]*[:=][ \t]*(?:["'][^"'\r\n]{4,}|[^\s"'\x60,;}\]]{4,})/i;
const bearerValue=/^Bearer[ \t]+[A-Za-z0-9_.~+/=-]{6,}/i;
const bearerHeader=/(?:^|[ \t"'])Authorization["']?[ \t]*:[ \t]*["']?Bearer[ \t]+[A-Za-z0-9_.~+/=-]{6,}/i;
const userinfoUrl=/https?:\/\/[^\s/:@"'<>]{1,256}:[^\s/@"'<>]{1,512}@[^\s/@"'<>]{1,253}/i;
const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const invalid=(line=null)=>({exit:2,findings:[{code:'INVALID_TRANSCRIPT',line}]});

function inspectText(text,found){
  if(privateHeader.test(text))found.add('PRIVATE_KEY_HEADER');
  if(keyPrefix.test(text))found.add('KEY_PREFIX_MARKER');
  if(assignment.test(text))found.add('SENSITIVE_ASSIGNMENT');
  if(bearerHeader.test(text))found.add('BEARER_HEADER');
  if(userinfoUrl.test(text))found.add('URL_USERINFO');
}

// Native parsing establishes syntax but does not preserve duplicate keys.
// Check the original JSON spelling before inspecting the parsed values.
function assertUniqueKeys(line){
  let at=0,nodes=0;
  const space=()=>{while(/[ \t\r\n]/.test(line[at]??''))at++;};
  function string(decode){
    const start=at++;
    while(at<line.length){
      const ch=line[at++];
      if(ch==='"')break;
      if(ch==='\\')at++;
    }
    return decode?JSON.parse(line.slice(start,at)):undefined;
  }
  function walk(depth){
    if(++nodes>maxRowNodes||depth>maxDepth)throw new Error();
    space();
    if(line[at]==='{'){
      at++;
      space();
      const names=new Set();
      while(line[at]!=='}'){
        const name=string(true);
        if(names.has(name))throw new Error();
        names.add(name);
        space();
        at++; // Colon; syntax was checked by JSON.parse.
        walk(depth+1);
        space();
        if(line[at]!==',')break;
        at++;
        space();
      }
      at++;
    }else if(line[at]==='['){
      at++;
      space();
      while(line[at]!==']'){
        walk(depth+1);
        space();
        if(line[at]!==',')break;
        at++;
      }
      at++;
    }else if(line[at]==='"'){
      string(false);
    }else{
      while(at<line.length&&!/[}\], \t\r\n]/.test(line[at]))at++;
    }
  }
  walk(0);
}

function inspectRow(line,found){
  const root=JSON.parse(line);
  if(!object(root))throw new Error();
  assertUniqueKeys(line);
  const pending=[[root,0]];
  let seen=0;
  while(pending.length){
    const [value,depth]=pending.pop();
    if(++seen>maxRowNodes||depth>maxDepth)throw new Error();
    if(typeof value==='string')inspectText(value,found);
    else if(value!==null&&typeof value==='object'){
      for(const [key,child] of Object.entries(value)){
        if(pending.length+seen>=maxRowNodes)throw new Error();
        if(typeof child==='string'){
          if(sensitiveKey.test(key)&&child.trim().length>=4)found.add('SENSITIVE_ASSIGNMENT');
          if(key.toLowerCase()==='authorization'&&bearerValue.test(child))found.add('BEARER_HEADER');
        }
        pending.push([child,depth+1]);
      }
    }
  }
}

/** Pre-share review only; do not return or retain any matched substring. */
export function checkTranscript(source,jsonl=false){
  if(typeof source!=='string')return invalid();
  const findings=[];
  let offset=0;
  for(let line=1;offset<source.length;line++){
    if(line>maxLines)return invalid();
    const newline=source.indexOf('\n',offset);
    const end=newline===-1?source.length:newline;
    const length=end-offset-(source[end-1]==='\r'?1:0);
    if(length>maxLineLength)return invalid(line);
    const body=source.slice(offset,offset+Math.max(0,length));
    offset=end+1;
    const found=new Set();
    if(jsonl){
      try{inspectRow(body,found);}catch{return invalid(line);}
    }else inspectText(body,found);
    for(const code of codes)if(found.has(code))findings.push({code,line});
  }
  return {exit:findings.length?1:0,findings};
}
