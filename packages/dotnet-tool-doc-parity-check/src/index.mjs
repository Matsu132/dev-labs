const object = x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own = (o,k)=>Object.hasOwn(o,k);
const literal = v=>typeof v==='string'&&v.trim()===v&&/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(v);
const knownEvidence = ['packageId','toolCommandName','assemblyName'];
const knownDocs = ['installPackageId','launchCommand'];

function evidence(value){
  if(value===undefined)return {state:'unknown'};
  if(!object(value)||Object.keys(value).some(k=>!['state','value'].includes(k)))return;
  if(value.state==='present'&&literal(value.value))return value;
  if(['absent','unknown'].includes(value.state)&&!own(value,'value'))return value;
}

export function checkDotnetToolDocs(metadataText,docsText){
  const m=decodeJson(metadataText,'metadata'),d=decodeJson(docsText,'documentation');
  if(m.code)return m;
  if(d.code)return d;
  if(!object(m.value)||Object.keys(m.value).some(k=>!knownEvidence.includes(k)))return {code:'INVALID_METADATA'};
  if(!object(d.value)||Object.keys(d.value).some(k=>!knownDocs.includes(k)))return {code:'INVALID_DOCUMENTATION'};
  const meta={};
  for(const field of knownEvidence){
    const row=evidence(m.value[field]);
    if(!row)return {code:'INVALID_METADATA_EVIDENCE',field};
    meta[field]=row;
  }
  for(const field of knownDocs){
    if(own(d.value,field)&&!literal(d.value[field]))return {code:'INVALID_DOCUMENTED_VALUE',field};
  }
  const findings=[];
  const install=meta.packageId;
  if(!own(d.value,'installPackageId'))findings.push({code:'DOCUMENTED_PACKAGE_ID_MISSING'});
  if(install.state==='absent')findings.push({code:'METADATA_PACKAGE_ID_ABSENT'});
  else if(install.state==='unknown')findings.push({code:'METADATA_PACKAGE_ID_UNCONFIRMED'});
  else if(own(d.value,'installPackageId')&&d.value.installPackageId.toLowerCase()!==install.value.toLowerCase()){
    findings.push({code:'PACKAGE_ID_MISMATCH'});
  }

  const command=meta.toolCommandName;
  const assembly=meta.assemblyName;
  const commandSource=command.state==='present'?'explicit'
    :command.state==='absent'&&assembly.state==='present'?'assembly-default':'unconfirmed';
  if(!own(d.value,'launchCommand'))findings.push({code:'DOCUMENTED_COMMAND_MISSING'});
  if(commandSource==='unconfirmed'){
    const code=command.state==='absent'&&assembly.state==='absent'
      ?'ASSEMBLY_NAME_ABSENT_FOR_DEFAULT':'LAUNCH_COMMAND_UNCONFIRMED';
    findings.push({code});
  }else if(own(d.value,'launchCommand')&&d.value.launchCommand!==(commandSource==='explicit'?command.value:assembly.value)){
    findings.push({code:'COMMAND_NAME_MISMATCH'});
  }

  return {state:findings.length?'findings':'matched',commandSource,findings};
}

function decodeJson(text, input) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return {code: 'INVALID_JSON', input};
  }
  // The main parser validates syntax; the lexical pass checks object keys before
  // last-value normalization could hide duplicate markers (including escapes).
  const lexemes = /"(?:[^"\\]|\\.)*"|[{}\[\]:]/g;
  const frames = [];
  for (const token of text.matchAll(lexemes)) {
    const t = token[0];
    if (t === '{' || t === '[') {
      frames.push(t === '{' ? new Set() : null);
      if (frames.length > 64) return {code: 'JSON_NESTING_LIMIT', input};
    } else if (t === '}' || t === ']') {
      frames.pop();
    } else if (t[0] === '"' && frames.at(-1)) {
      let at = token.index + t.length;
      while (at < text.length && /[ \t\r\n]/.test(text[at])) at++;
      if (text[at] === ':') {
        const key = JSON.parse(t);
        const keys = frames.at(-1);
        if (keys.has(key)) return {code: 'DUPLICATE_JSON_PROPERTY', input};
        keys.add(key);
      }
    }
  }
  return {value};
}
