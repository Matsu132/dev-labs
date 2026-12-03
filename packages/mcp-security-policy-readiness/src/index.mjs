const recognized=['.github/SECURITY.md','SECURITY.md','docs/SECURITY.md'];
const minLength=160;
const maxPolicyLength=32768;
const maxFiles=4096;
const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const invalid=()=>({exit:2,report:{policies:[],findings:[{code:'INVALID_INVENTORY'}]}});
const reporting=/\b(report(?:s|ing)?|disclos(?:e|ure)|contact)\b/i;
const versions=/\bversions?\b/i;
const supported=/\b(?:un)?supported\b/i;
const versionDetail=/(?:\d|\b(?:latest|current|maintained|release|unsupported|end.of.life)\b)/i;
const placeholderTodo=/\b(?:TODO|TBD)\b/;
const placeholderPrompt=/(?:\[(?:insert|replace|add)\b[^\x5B\x5D\n]*\]|<(?:insert|replace|add)\b[^<>\n]*>)/i;
const placeholderTemplate=/\buse this section to (?:tell|describe|explain)\b/i;
const placeholderContact=/(?:@|https?:\/\/)(?:www\.)?example\.(?:com|net|org)\b/i;
const email=/[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@([A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,63})(?![A-Za-z0-9-]|\.[A-Za-z0-9])/g;
const https=/https:\/\/[^\s<>()\[\]\"']+/gi;

function validPath(path){
  return typeof path==='string'&&path.length>0&&path.length<=1024&&!/[\u0000-\u001f\\]/.test(path)&&
    path.split('/').every(part=>part&&part!=='.'&&part!=='..');
}

function exampleHost(host){
  return /^(?:www\.)?example\.(?:com|net|org)$/i.test(host);
}
function contactIn(line){
  for(const match of line.matchAll(email)){
    if(!exampleHost(match[1]))return true;
  }
  for(const match of line.matchAll(https)){
    try{
      const url=new URL(match[0]);
      if(url.protocol==='https:'&&url.hostname.includes('.')&&!url.username&&!url.password&&
        !exampleHost(url.hostname))return true;
    }catch{/* text not shaped like a usable route */}
  }
  return false;
}

function removeComments(text){
  const visible=[];
  let offset=0;
  for(;;){
    const start=text.indexOf('<!--',offset);
    if(start<0){visible.push(text.slice(offset));break;}
    visible.push(text.slice(offset,start));
    const end=text.indexOf('-->',start+4);
    if(end<0)break;
    visible.push(' ');
    offset=end+3;
  }
  return visible.join('');
}

function signals(text){
  const lines=removeComments(text).split(/\r?\n/);
  let reportingLevel=0,versionLevel=0;
  let contact=false,versionGuidance=false;
  for(const line of lines){
    const heading=/^ {0,3}(#{1,6})[ \t]+(.+)$/.exec(line);
    if(heading){
      const level=heading[1].length,title=heading[2];
      if(level<=reportingLevel)reportingLevel=0;
      if(level<=versionLevel)versionLevel=0;
      if(reporting.test(title))reportingLevel=level;
      if(reportingLevel&&contactIn(title))contact=true;
      if(versions.test(title)&&supported.test(title))versionLevel=level;
      continue;
    }
    if((reportingLevel||reporting.test(line))&&contactIn(line))contact=true;
    if(versionLevel&&versionDetail.test(line)&&!placeholderTodo.test(line)&&!placeholderPrompt.test(line)&&
      !placeholderTemplate.test(line))versionGuidance=true;
  }
  for(let i=0;i+2<lines.length;i++){
    if(lines[i].includes('|')&&versions.test(lines[i])&&supported.test(lines[i])&&
      /^\s*\|?[ :|\-]+\s*$/.test(lines[i+1])&&lines[i+1].includes('-')&&
      lines[i+2].includes('|')&&versionDetail.test(lines[i+2])&&!placeholderTodo.test(lines[i+2])&&
      !placeholderPrompt.test(lines[i+2]))versionGuidance=true;
  }
  return {contact,versionGuidance};
}

/** Check a synthetic saved file inventory and included policy text, not a repository. */
export function checkReadiness(input){
  if(!object(input)||Object.keys(input).some(key=>key!=='files'&&key!=='policies')||
    !Array.isArray(input.files)||input.files.length>maxFiles||!input.files.every(validPath)||
    new Set(input.files).size!==input.files.length)return invalid();
  const inventory=new Set(input.files);
  const saved=Object.hasOwn(input,'policies')?input.policies:{};
  if(!object(saved)||Object.entries(saved).some(([path,content])=>
    !recognized.includes(path)||!inventory.has(path)||typeof content!=='string'||content.length>maxPolicyLength))return invalid();

  const policies=[],findings=[];
  for(const file of recognized){
    if(!inventory.has(file))continue;
    if(!Object.hasOwn(saved,file)){
      policies.push({file,contentSaved:false});
      findings.push({code:'POLICY_CONTENT_NOT_SAVED',file});
      continue;
    }
    const text=saved[file];
    const {contact,versionGuidance}=signals(text);
    policies.push({file,contentSaved:true,contact,versionGuidance});
    const add=code=>findings.push({code,file});
    const length=text.trim().length;
    if(!length)add('POLICY_EMPTY');
    else if(length<minLength)add('POLICY_TOO_SHORT');
    if(!contact)add('CONTACT_ROUTE_MISSING');
    if(!versionGuidance)add('VERSION_GUIDANCE_MISSING');
    if(placeholderTodo.test(text))add('PLACEHOLDER_TODO');
    if(placeholderPrompt.test(text))add('PLACEHOLDER_PROMPT');
    if(placeholderTemplate.test(text))add('PLACEHOLDER_TEMPLATE');
    if(placeholderContact.test(text))add('PLACEHOLDER_EXAMPLE_CONTACT');
  }
  if(!policies.length)findings.push({code:'SECURITY_POLICY_MISSING'});
  return {exit:findings.length?1:0,report:{policies,findings}};
}
