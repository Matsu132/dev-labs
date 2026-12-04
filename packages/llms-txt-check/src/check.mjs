function heading(line) {
  const match=/^ {0,3}(#{1,6})(?:[ \t]+|$)(.*)$/u.exec(line);
  return match && {level:match[1].length,title:match[2].replace(/(?:^|[ \t]+)#+[ \t]*$/u,'').trim()};
}
function column(whitespace,start=0){
  for(const ch of whitespace)start+=ch==='\t'?4-start%4:1;
  return start;
}
function listItem(line){
  const item=/^([ \t]*)([-+*]|\d{1,9}[.)])([ \t]+)(.*)$/u.exec(line);
  if(!item)return undefined;
  const indent=column(item[1]),markerEnd=indent+item[2].length;
  const contentStart=column(item[3],markerEnd);
  return {indent,contentIndent:contentStart-markerEnd<=4?contentStart:markerEnd+1,body:item[4]};
}
function destination(body) {
  const link=/^\[(?:\\.|[^\]\\])+\]\(/u.exec(body);
  if(!link)return null;
  const rest=body.slice(link[0].length);
  let end=0,depth=0,target;
  if(rest.startsWith('<')){
    end=rest.indexOf('>');
    if(end<2||rest[end+1]!==')')return null;
    target=rest.slice(1,end++);
  }else{
    for(;end<rest.length;end++){
      const token=rest[end];
      if(token==='(')depth++;
      if(token===')'){
        if(!depth)break;
        depth--;
      }
    }
    target=rest.slice(0,end);
  }
  if(rest[end]!==')'||!target||!/^(?:[ \t]*:[^\r\n]*)?[ \t]*$/u.test(rest.slice(end+1)))return null;
  return target;
}
function urlType(value){
  if(/[\s\\<>\u0000-\u001f\u007f]/u.test(value))return 'invalid';
  if(!/^[a-z][a-z\d+.-]*:/iu.test(value)){
    try{new URL(value,'https://offline.invalid/');return 'relative';}catch{return 'invalid';}
  }
  if(!/^https?:\/\/[^/?#]/iu.test(value))return 'invalid';
  try{new URL(value);return 'absolute';}catch{return 'invalid';}
}
export function checkLlms(text,{strict=false}={}){
  const lines=text.replace(/^\uFEFF/u,'').split(/\r\n|\r|\n/u);
  if(lines.length>5000)throw Error('Input exceeds line limit');
  const findings=[],seen=new Set();
  let h1=false,section=0,optional=false,base,baseSeen=false,fence;
  let summary=false,summaryEnded=false,listStarted=false,contentIndent;
  const add=(code,line)=>findings.push({code,line,section:section||null});
  for(const [i,line] of lines.entries()){
    const number=i+1;
    if(!line.trim()){
      if(section&&summary)summaryEnded=true;
      continue;
    }
    const fenceMatch=/^ {0,3}(\x60{3,}|~{3,})(.*)$/u.exec(line);
    if(fence){
      if(fenceMatch&&fenceMatch[1][0]===fence[0]&&fenceMatch[1].length>=fence.length&&!fenceMatch[2].trim())fence=undefined;
      continue;
    }
    const h=heading(line);
    if(h?.level===1){
      if(h1)add('MULTIPLE_H1',number);
      else if(h.title)h1=true;
      else add('EMPTY_H1',number);
      continue;
    }
    if(!h1)add('CONTENT_BEFORE_H1',number);
    if(h?.level===2){
      section++;
      const isOptional=h.title==='Optional';
      if(strict&&optional)add(isOptional?'DUPLICATE_OPTIONAL':'OPTIONAL_NOT_LAST',number);
      optional||=isOptional;
      summary=summaryEnded=listStarted=false;
      contentIndent=undefined;
      continue;
    }
    if(h&&h.level>2&&(strict||section)){
      add('UNSUPPORTED_HEADING',number);
      continue;
    }
    if(fenceMatch){
      fence=fenceMatch[1];
      if(section)add('NON_LIST_CONTENT',number);
      continue;
    }
    if(!section){
      if(/^Base URL:/u.test(line)){
        const value=line.slice('Base URL:'.length).trim();
        if(baseSeen||urlType(value)!=='absolute')add('INVALID_BASE_URL',number);
        else {
          const baseUrl=new URL(value);
          if(!baseUrl.pathname.endsWith('/'))baseUrl.pathname+='/';
          base=baseUrl.href;
        }
        baseSeen=true;
      }
      continue;
    }
    const item=listItem(line);
    // A marker at or beyond the active item's content column is nested, not a sibling.
    if(item&&contentIndent!==undefined&&item.indent>=contentIndent){add('NESTED_LIST_ITEM',number);continue;}
    if(!item||item.indent>3){
      if(strict||listStarted||summaryEnded||/^ {0,3}(?:>|<\/?|\|)/u.test(line))add('NON_LIST_CONTENT',number);
      else summary=true;
      continue;
    }
    listStarted=true;
    contentIndent=item.contentIndent;
    const target=destination(item.body);
    if(target===null){add('INVALID_LINK_ITEM',number);continue;}
    const kind=urlType(target);
    if(kind==='invalid'){add('INVALID_LINK_URL',number);continue;}
    if(strict&&kind==='relative')add('RELATIVE_LINK',number);
    const key=kind==='absolute'||base?new URL(target,base).href:'relative:'+target;
    if(seen.has(key))add('DUPLICATE_LINK',number);
    seen.add(key);
  }
  if(!h1)findings.unshift({code:'MISSING_H1',line:null,section:null});
  return findings;
}
